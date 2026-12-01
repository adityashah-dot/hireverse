/**
 * "Screen this job": bulk resume intake and bulk skills-test delivery.
 *
 * Runs inline (no BullMQ) so bulk screening works even when Redis is down, and generates ONE
 * question set per job that every candidate gets (shuffled), which is cheaper, faster, and makes
 * scores directly comparable across the shortlist.
 */
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { uploadToS3 } from '@/lib/storage'
import { extractTextFromFile, generateFileKey, getContentType } from '@/lib/file-utils'
import { parseResume } from '@/lib/ai/parse-resume'
import { processResume } from '@/lib/ai/process-resume'
import { spendCredits, addCredits, OutOfCreditsError } from '@/lib/billing/credits'
import { generateQuestions } from '@/lib/ai/generate-questions'
import { sendEmail, assessmentInviteHtml, companySender } from '@/lib/email'
import { whatsappConfigured, sendAssessmentInviteWhatsApp, clickToChatLink, normalizePhone } from '@/lib/whatsapp'

export const RESUME_EXTENSIONS = ['pdf', 'doc', 'docx', 'txt']
export const MAX_RESUME_BYTES = 10 * 1024 * 1024

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type ScreenResumeResult =
  | { status: 'created'; candidateId: string; name: string; email: string; skillMatch: number | null }
  | { status: 'duplicate'; candidateId: string; name: string; email: string }
  | { status: 'error'; error: string; code?: 'no_credits' }

function nameFromFilename(filename: string) {
  return (
    filename
      .replace(/\.[^.]+$/, '')
      .replace(/[_\-.]+/g, ' ')
      .replace(/\b(resume|cv|final|updated|new)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim() || 'Unnamed candidate'
  )
}

/** Upload one resume file, parse it, and add the candidate to the job (or report a duplicate). */
export async function screenResumeFile(
  job: { id: string; companyId: string },
  file: { name: string; buffer: Buffer },
  userId?: string,
): Promise<ScreenResumeResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (!RESUME_EXTENSIONS.includes(ext)) return { status: 'error', error: `Unsupported file type .${ext}` }
  if (file.buffer.length > MAX_RESUME_BYTES) return { status: 'error', error: 'File is larger than 10 MB' }

  const key = generateFileKey('resumes', file.name)
  await uploadToS3(file.buffer, key, getContentType(file.name))

  let resumeText: string
  try {
    resumeText = (await extractTextFromFile(key)).trim()
  } catch {
    return { status: 'error', error: 'Could not read text from this file' }
  }
  if (resumeText.length < 50) {
    return { status: 'error', error: 'No readable text (scanned image PDFs are not supported yet)' }
  }

  // 1 credit per resume read by the AI. Refunded if parsing fails or it turns out to be a duplicate.
  try {
    await spendCredits(job.companyId, 1, { reason: 'resume_parsed', note: file.name })
  } catch (e) {
    if (e instanceof OutOfCreditsError) {
      return { status: 'error', code: 'no_credits', error: 'Out of credits. Buy a pack to keep screening.' }
    }
    throw e
  }
  const refund = (note: string, candidateId?: string) =>
    addCredits(job.companyId, 1, { reason: 'refund', note, candidateId }).catch(() => {})

  let parsed: Awaited<ReturnType<typeof parseResume>>
  try {
    parsed = await parseResume(resumeText)
  } catch (e) {
    await refund(`Parsing failed: ${file.name}`)
    throw e
  }
  const email = parsed.email?.trim().toLowerCase()
  const name = parsed.name?.trim() || nameFromFilename(file.name)
  if (!email || !EMAIL_RE.test(email)) {
    await refund(`No email in ${file.name}`)
    return { status: 'error', error: 'No email address found in the resume (credit refunded)' }
  }

  const existing = await prisma.candidate.findFirst({
    where: { jobId: job.id, email },
    select: { id: true, name: true },
  })
  if (existing) {
    await refund(`Duplicate: ${file.name}`, existing.id)
    return { status: 'duplicate', candidateId: existing.id, name: existing.name, email }
  }

  const candidate = await prisma.candidate.create({
    data: {
      jobId: job.id,
      name,
      email,
      phone: parsed.phone || null,
      location: parsed.location || null,
      linkedIn: parsed.linkedIn || null,
      resumeUrl: key,
      source: 'bulk-screening',
    },
  })

  const { match } = (await processResume(candidate.id, { resumeText, parsed }))!

  await prisma.activityLog.create({
    data: { action: 'candidate_bulk_added', candidateId: candidate.id, userId, details: { file: file.name } as any },
  })

  return { status: 'created', candidateId: candidate.id, name, email, skillMatch: match.score ?? null }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Reuse this job's AI-generated questions if there are enough, otherwise generate a set once. */
export async function getJobQuestionSet(
  job: { id: string; title: string; skills: string[]; experienceLevel: string },
  count: number,
): Promise<string[]> {
  const existing = await prisma.question.findMany({
    where: { jobId: job.id, isAiGenerated: true },
    orderBy: { createdAt: 'desc' },
    take: count,
    select: { id: true },
  })
  if (existing.length >= count) return existing.map((q) => q.id)

  const generated = await generateQuestions({
    jobTitle: job.title,
    skills: job.skills,
    experienceLevel: job.experienceLevel,
    count,
  })
  if (!generated.length) throw new Error('The AI could not generate questions for this job')

  const saved = await prisma.$transaction(
    generated.map((q) =>
      prisma.question.create({
        data: {
          text: q.text,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          category: q.category,
          difficulty: q.difficulty,
          jobId: job.id,
          isAiGenerated: true,
        },
        select: { id: true },
      }),
    ),
  )
  return saved.map((q) => q.id)
}

export type SendTestResult =
  | {
      candidateId: string
      status: 'sent'
      name: string
      email: string
      assessmentUrl: string
      emailed: boolean
      emailError?: string
      /** true = sent through the WhatsApp Cloud API; false = tried and failed; null = not attempted */
      whatsapped: boolean | null
      whatsappError?: string
      /** wa.me link with the invite typed in, for sending by hand */
      whatsappLink: string | null
    }
  | { candidateId: string; status: 'skipped'; reason: string }
  | { candidateId: string; status: 'error'; reason: string }

/** Send the job's skills test to many candidates at once. */
export async function sendTestsToCandidates(params: {
  jobId: string
  companyId: string
  candidateIds: string[]
  userId?: string
  questionCount?: number
}): Promise<{ questionCount: number; results: SendTestResult[] }> {
  const job = await prisma.job.findFirst({
    where: { id: params.jobId, companyId: params.companyId },
    include: { company: { include: { settings: true } } },
  })
  if (!job) throw new Error('Job not found')

  const candidates = await prisma.candidate.findMany({
    where: { id: { in: params.candidateIds }, jobId: job.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      assessments: {
        where: { status: { in: ['PREPARING', 'PENDING', 'IN_PROGRESS', 'COMPLETED'] as any[] } },
        select: { status: true },
      },
    },
  })

  const settings = job.company.settings
  const duration = settings?.defaultAssessmentDuration ?? 30
  const expiresAt = new Date(Date.now() + (settings?.assessmentLinkExpiryDays ?? 3) * 24 * 60 * 60 * 1000)
  const sender = companySender(settings, job.company.name)
  const appUrl = process.env.APP_URL || process.env.NEXTAUTH_URL || ''

  const results: SendTestResult[] = []
  const eligible = candidates.filter((c) => {
    if (c.assessments.some((a) => a.status === 'COMPLETED')) {
      results.push({ candidateId: c.id, status: 'skipped', reason: 'Already took the test' })
      return false
    }
    if (c.assessments.length) {
      results.push({ candidateId: c.id, status: 'skipped', reason: 'Test already sent' })
      return false
    }
    return true
  })
  const found = new Set(candidates.map((c) => c.id))
  for (const id of params.candidateIds) {
    if (!found.has(id)) results.push({ candidateId: id, status: 'error', reason: 'Candidate not in this job' })
  }
  if (!eligible.length) return { questionCount: 0, results }

  const questionIds = (await getJobQuestionSet(job, params.questionCount ?? 15)).slice(0, params.questionCount ?? 15)

  for (const c of eligible) {
    try {
      const assessment = await prisma.assessment.create({
        data: {
          sessionToken: crypto.randomBytes(32).toString('hex'),
          candidateId: c.id,
          jobId: job.id,
          questionIds: shuffle(questionIds),
          questionCount: questionIds.length,
          duration,
          expiresAt,
          status: 'PENDING',
        },
      })
      const assessmentUrl = `${appUrl}/assessment/${assessment.sessionToken}`
      await prisma.candidate.update({ where: { id: c.id }, data: { stage: 'ASSESSMENT_SENT' } })
      // The test exists and the link works even if email fails, so the recruiter can share it another way.
      let emailed = true
      let emailError: string | undefined
      await sendEmail({
        ...sender,
        to: c.email,
        subject: `Assessment Invitation: ${job.title} at ${job.company.name}`,
        html: assessmentInviteHtml({
          candidateName: c.name,
          jobTitle: job.title,
          companyName: job.company.name,
          assessmentUrl,
          duration,
          expiresAt,
        }),
      }).catch((err: Error) => {
        emailed = false
        emailError = err.message?.split('\n')[0] || 'Email failed'
      })

      // WhatsApp: Indian candidates often reply there far faster than to email
      let whatsapped: boolean | null = null
      let whatsappError: string | undefined
      const hasMobile = !!normalizePhone(c.phone)
      if (whatsappConfigured() && hasMobile) {
        try {
          await sendAssessmentInviteWhatsApp({
            phone: c.phone,
            candidateName: c.name,
            companyName: job.company.name,
            jobTitle: job.title,
            url: assessmentUrl,
            expiresAt,
          })
          whatsapped = true
        } catch (err) {
          whatsapped = false
          whatsappError = (err as Error).message
        }
      }
      const whatsappLink = hasMobile
        ? clickToChatLink(
            c.phone,
            `Hi ${c.name.split(' ')[0]}, ${job.company.name} has invited you to a skills test for the ${job.title} role. Take it here: ${assessmentUrl}`,
          )
        : null
      await prisma.activityLog.create({
        data: {
          action: 'assessment_sent',
          candidateId: c.id,
          userId: params.userId,
          details: { assessmentId: assessment.id, via: 'screen-job', questionCount: questionIds.length, emailed, whatsapped } as any,
        },
      })
      results.push({
        candidateId: c.id, status: 'sent', name: c.name, email: c.email, assessmentUrl,
        emailed, emailError, whatsapped, whatsappError, whatsappLink,
      })
    } catch (err) {
      results.push({ candidateId: c.id, status: 'error', reason: (err as Error).message || 'Failed to send' })
    }
  }

  return { questionCount: questionIds.length, results }
}
