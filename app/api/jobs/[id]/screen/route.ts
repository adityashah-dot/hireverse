import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { integrityAssessmentSelect, integrityAiSessionSelect, withIntegrity } from '@/lib/integrity-data'
import { rankShortlist } from '@/lib/shortlist'

/** Ranked shortlist for one job: fit score, screening step and integrity for every candidate. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const job = await prisma.job.findFirst({
      where: { id, companyId: user.companyId },
      select: { id: true, title: true, status: true, skills: true, department: true },
    })
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    const raw = await prisma.candidate.findMany({
      where: { jobId: id, isArchived: false },
      select: {
        id: true, name: true, email: true, stage: true, skillMatch: true, resumeParsed: true,
        matchingSkills: true, missingSkills: true, createdAt: true,
        assessments: { orderBy: { createdAt: 'desc' }, take: 1, select: { ...integrityAssessmentSelect, sessionToken: true } },
        interviews: {
          where: { aiSession: { status: 'completed' } },
          orderBy: { scheduledAt: 'desc' },
          take: 1,
          select: { aiSession: { select: integrityAiSessionSelect } },
        },
      },
      take: 1000,
    })
    const appUrl = process.env.APP_URL || process.env.NEXTAUTH_URL || ''
    const interviewScore = new Map(raw.map((c) => [c.id, c.interviews[0]?.aiSession?.finalScore ?? null]))
    const candidates = await withIntegrity(raw)

    const rows = rankShortlist(
      candidates.map(({ resumeParsed, assessments, ...c }) => {
        const a = assessments[0]
        const open = a && ['PENDING', 'IN_PROGRESS'].includes(a.status)
        return {
          ...c,
          testUrl: open ? `${appUrl}/assessment/${a.sessionToken}` : null,
          parsed: resumeParsed != null,
          testStatus: a?.status ?? null,
          testScore: a?.status === 'COMPLETED' ? a.score ?? null : null,
          interviewScore: interviewScore.get(c.id) ?? null,
          integrityLevel: c.integrity.level,
          integrityScore: c.integrity.score,
        }
      }),
    )

    return NextResponse.json({ data: { job, rows } })
  } catch (error) {
    console.error('Screen job GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
