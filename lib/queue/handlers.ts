/**
 * Background job handlers, shared by the BullMQ worker (lib/queue/worker.ts) and by inline mode
 * (lib/queue/index.ts runs them right after the HTTP response when Redis isn't configured,
 * which is how it works on Vercel without a separate worker process).
 */
import { processResume } from '@/lib/ai/process-resume'
import { generateQuestions } from '@/lib/ai/generate-questions'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import {
  sendEmail,
  assessmentInviteHtml,
  assessmentCompletedHtml,
  applicationReceivedHtml,
  assessmentResultCandidateHtml,
  newApplicationRecruiterHtml,
} from '@/lib/email'

// From/Reply-To chosen by the company (see companySender in lib/email.ts), if the job carries one.
function senderFrom(data: { from?: string; replyTo?: string } | undefined) {
  return { from: data?.from || undefined, replyTo: data?.replyTo || undefined }
}

export async function handleResumeJob(data: { candidateId: string }) {
  logger.info('Processing resume', { candidateId: data.candidateId })
  await processResume(data.candidateId)
  logger.info('Resume processed', { candidateId: data.candidateId })
}

export async function handleEmailJob(name: string, data: any) {
  logger.info('Sending email', { jobName: name })

    switch (name) {
      case 'assessment-invite': {
        const { to, candidateName, jobTitle, companyName, assessmentUrl, duration, expiresAt, customMessage } = data
        await sendEmail({
          ...senderFrom(data),
          to,
          subject: `Assessment Invitation: ${jobTitle} at ${companyName}`,
          html: assessmentInviteHtml({
            candidateName,
            jobTitle,
            companyName,
            assessmentUrl,
            duration,
            expiresAt: new Date(expiresAt),
            customMessage,
          }),
        })
        break
      }

      case 'assessment-completed': {
        const { to, recruiterName, candidateName, jobTitle, score, passed, resultsUrl } = data
        await sendEmail({
          ...senderFrom(data),
          to,
          subject: `Assessment Completed: ${candidateName} scored ${score}%`,
          html: assessmentCompletedHtml({
            recruiterName,
            candidateName,
            jobTitle,
            score,
            passed,
            resultsUrl,
          }),
        })
        break
      }

      case 'application-received': {
        const { to, candidateName, jobTitle, companyName } = data
        await sendEmail({
          ...senderFrom(data),
          to,
          subject: `Application Received — ${jobTitle}`,
          html: applicationReceivedHtml({ candidateName, jobTitle, companyName }),
        })
        break
      }

      case 'assessment-result-candidate': {
        const { to, candidateName, jobTitle, companyName, score, passed, topicScores, applicationStatusUrl } = data
        await sendEmail({
          ...senderFrom(data),
          to,
          subject: `Assessment Results — ${jobTitle} at ${companyName}`,
          html: assessmentResultCandidateHtml({
            candidateName,
            jobTitle,
            companyName,
            score,
            passed,
            topicScores: topicScores || {},
            applicationStatusUrl: applicationStatusUrl || '',
          }),
        })
        break
      }

      case 'new-application': {
        const { to, recruiterName, candidateName, candidateEmail, jobTitle, candidateUrl } = data
        await sendEmail({
          to,
          subject: `New application: ${candidateName} for ${jobTitle}`,
          html: newApplicationRecruiterHtml({ recruiterName, candidateName, candidateEmail, jobTitle, candidateUrl }),
        })
        break
      }

      default:
        logger.warn('Unknown email job', { jobName: name })
    }
}

export async function handleAssessmentJob(data: any) {
    const {
      assessmentId,
      candidateId,
      jobTitle,
      skills,
      experienceLevel,
      questionCount,
      jobId,
      difficultyMix,
      focusTopics,
      candidateContext,
      emailData,
    } = data

    logger.info('Generating assessment questions', { assessmentId, questionCount })

    const questions = await generateQuestions({
      jobTitle,
      skills,
      experienceLevel,
      count: questionCount,
      difficultyMix,
      focusTopics,
      candidateContext,
    })

    if (questions.length === 0) {
      throw new Error(`No questions generated for assessment ${assessmentId}`)
    }

    const savedQuestions = await prisma.$transaction(
      questions.map((q) =>
        prisma.question.create({
          data: {
            text: q.text,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            category: q.category,
            difficulty: q.difficulty,
            jobId,
            isAiGenerated: true,
          },
        })
      )
    )

    await prisma.assessment.update({
      where: { id: assessmentId },
      data: {
        questionIds: savedQuestions.map((q) => q.id),
        questionCount: savedQuestions.length,
        status: 'PENDING',
      },
    })

    await sendEmail({
      ...senderFrom(emailData),
      to: emailData.to,
      subject: `Assessment Invitation: ${emailData.jobTitle} at ${emailData.companyName}`,
      html: assessmentInviteHtml({
        candidateName: emailData.candidateName,
        jobTitle: emailData.jobTitle,
        companyName: emailData.companyName,
        assessmentUrl: emailData.assessmentUrl,
        duration: emailData.duration,
        expiresAt: new Date(emailData.expiresAt),
        customMessage: emailData.customMessage,
      }),
    })

    logger.info('Assessment ready', { assessmentId, questionCount: savedQuestions.length })
}
