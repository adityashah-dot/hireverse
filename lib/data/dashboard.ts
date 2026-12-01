import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { integrityAssessmentSelect, integrityAiSessionSelect, withIntegrity } from '@/lib/integrity-data'
import { rankShortlist } from '@/lib/shortlist'

/** Best tested candidates across all jobs, plus how many need an integrity review. */
async function fetchShortlistSnapshot(companyId: string) {
  const raw = await prisma.candidate.findMany({
    where: { job: { companyId }, isArchived: false, assessments: { some: { status: 'COMPLETED' } } },
    select: {
      id: true, name: true, skillMatch: true,
      job: { select: { id: true, title: true } },
      assessments: { where: { status: 'COMPLETED' }, orderBy: { completedAt: 'desc' }, take: 1, select: integrityAssessmentSelect },
      interviews: {
        where: { aiSession: { status: 'completed' } },
        orderBy: { scheduledAt: 'desc' },
        take: 1,
        select: { aiSession: { select: integrityAiSessionSelect } },
      },
    },
    orderBy: { updatedAt: 'desc' },
    take: 200,
  })
  const interviewScore = new Map(raw.map((c) => [c.id, c.interviews[0]?.aiSession?.finalScore ?? null]))
  const candidates = await withIntegrity(raw)
  const rows = rankShortlist(
    candidates.map((c) => ({
      ...c,
      testStatus: 'COMPLETED',
      testScore: c.assessments[0]?.score ?? null,
      interviewScore: interviewScore.get(c.id) ?? null,
      integrityLevel: c.integrity.level,
      integrityScore: c.integrity.score,
    })),
  )
  return {
    needsReview: candidates.filter((c) => c.integrity.level === 'review' || c.integrity.level === 'flagged').length,
    tested: candidates.length,
    top: rows.slice(0, 5).map((r) => ({
      id: r.candidate.id,
      name: r.candidate.name,
      jobTitle: r.candidate.job.title,
      fitScore: r.fitScore,
      evidence: r.evidence,
      recommended: r.recommended,
      integrity: { score: r.candidate.integrity.score, level: r.candidate.integrity.level, label: r.candidate.integrity.label },
    })),
  }
}

async function _fetchDashboardAnalytics(companyId: string, rangeDays: number) {
  const now = new Date()
  const rangeStart = new Date(now.getTime() - rangeDays * 24 * 60 * 60 * 1000)
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  const [
    totalJobs,
    jobsInRange,
    activeJobs,
    totalCandidates,
    candidatesInRange,
    newCandidatesThisWeek,
    assessmentsSent,
    assessmentsInRange,
    assessmentsCompleted,
    hiredCount,
    offersInRange,
    avgScore,
    stageBreakdown,
    topJobs,
    recentActivities,
    shortlist,
    sharedShortlists,
  ] = await Promise.all([
    prisma.job.count({ where: { companyId } }),
    prisma.job.count({ where: { companyId, createdAt: { gte: rangeStart } } }),
    prisma.job.count({ where: { companyId, status: 'ACTIVE' } }),
    prisma.candidate.count({ where: { job: { companyId }, isArchived: false } }),
    prisma.candidate.count({ where: { job: { companyId }, isArchived: false, createdAt: { gte: rangeStart } } }),
    prisma.candidate.count({ where: { job: { companyId }, isArchived: false, createdAt: { gte: sevenDaysAgo } } }),
    prisma.assessment.count({ where: { job: { companyId } } }),
    prisma.assessment.count({ where: { job: { companyId }, createdAt: { gte: rangeStart } } }),
    prisma.assessment.count({ where: { job: { companyId }, status: 'COMPLETED' } }),
    prisma.candidate.count({ where: { job: { companyId }, stage: 'HIRED' } }),
    prisma.candidate.count({ where: { job: { companyId }, stage: 'HIRED', updatedAt: { gte: rangeStart } } }),
    prisma.assessment.aggregate({
      where: { job: { companyId }, status: 'COMPLETED', score: { not: null } },
      _avg: { score: true },
    }),
    prisma.candidate.groupBy({
      by: ['stage'],
      where: { job: { companyId }, isArchived: false },
      _count: true,
    }),
    prisma.job.findMany({
      where: { companyId, status: 'ACTIVE' },
      select: {
        id: true,
        title: true,
        department: true,
        totalApplications: true,
        _count: { select: { candidates: true } },
      },
      orderBy: { totalApplications: 'desc' },
      take: 5,
    }),
    prisma.activityLog.findMany({
      where: { candidate: { job: { companyId } }, createdAt: { gte: rangeStart } },
      include: {
        candidate: { select: { name: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    fetchShortlistSnapshot(companyId).catch(() => ({ needsReview: 0, tested: 0, top: [] })),
    prisma.activityLog.count({ where: { action: 'shortlist_shared', user: { companyId } } }),
  ])

  const pipelineMap: Record<string, number> = {}
  for (const item of stageBreakdown) {
    pipelineMap[item.stage] = item._count
  }

  return {
    overview: {
      rangeDays,
      totalJobs,
      jobsInRange,
      activeJobs,
      totalCandidates,
      candidatesInRange,
      newCandidatesThisWeek,
      assessmentsSent,
      assessmentsInRange,
      assessmentsCompleted,
      assessmentCompletionRate:
        assessmentsSent > 0 ? Math.round((assessmentsCompleted / assessmentsSent) * 100) : 0,
      hiredCount,
      offersInRange,
      avgAssessmentScore: Math.round(avgScore._avg.score || 0),
    },
    pipeline: {
      APPLIED: pipelineMap['APPLIED'] || 0,
      SCREENING: pipelineMap['SCREENING'] || 0,
      SHORTLISTED: pipelineMap['SHORTLISTED'] || 0,
      ASSESSMENT_SENT: pipelineMap['ASSESSMENT_SENT'] || 0,
      ASSESSMENT_DONE: pipelineMap['ASSESSMENT_DONE'] || 0,
      INTERVIEW: pipelineMap['INTERVIEW'] || 0,
      OFFER: pipelineMap['OFFER'] || 0,
      HIRED: pipelineMap['HIRED'] || 0,
      REJECTED: pipelineMap['REJECTED'] || 0,
    },
    topJobs,
    recentActivities,
    shortlist,
    onboarding: {
      createdJob: totalJobs > 0,
      publishedJob: activeJobs > 0,
      addedCandidates: totalCandidates > 0,
      sentTest: assessmentsSent > 0,
      sharedShortlist: sharedShortlists > 0,
    },
  }
}

export function fetchDashboardAnalytics(companyId: string, rangeDays: number) {
  return unstable_cache(
    () => _fetchDashboardAnalytics(companyId, rangeDays),
    [`dashboard-analytics-v2-${companyId}-${rangeDays}`],
    { revalidate: 60, tags: [`dashboard-analytics-${companyId}`] }
  )()
}
