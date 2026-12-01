import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { unstable_cache } from 'next/cache'
import CandidatesClient from './CandidatesClient'
import { integrityAssessmentSelect, integrityAiSessionSelect, withIntegrity } from '@/lib/integrity-data'

async function getInitialData(companyId: string) {
  return unstable_cache(
    () => Promise.all([
      prisma.candidate.findMany({
        where: { job: { companyId }, isArchived: false },
        include: {
          job: { select: { id: true, title: true } },
          _count: { select: { assessments: true, notes: true } },
          assessments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: integrityAssessmentSelect,
          },
          interviews: {
            where: { aiSession: { status: 'completed' } },
            orderBy: { scheduledAt: 'desc' },
            take: 1,
            select: { aiSession: { select: integrityAiSessionSelect } },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.job.findMany({
        where: { companyId },
        select: { id: true, title: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]),
    [`candidates-page-initial-${companyId}`],
    { revalidate: 30, tags: [`candidates-${companyId}`] }
  )()
}

export default async function CandidatesPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in')

  const [rawCandidates, jobs] = await getInitialData(user.companyId).catch(() => [[], []] as [any[], any[]])
  const candidates = await withIntegrity(rawCandidates).catch(() => rawCandidates)

  return <CandidatesClient initialCandidates={candidates} initialJobs={jobs} />
}
