import { prisma } from '@/lib/prisma'
import { computeIntegrity, type IntegrityReport, type IntegrityViolation } from '@/lib/integrity'

/** Prisma select for the assessment fields the integrity score needs. */
export const integrityAssessmentSelect = {
  id: true,
  status: true,
  score: true,
  tabSwitchCount: true,
  duration: true,
  startedAt: true,
  completedAt: true,
} as const

/** Prisma select for the AI-interview fields the integrity score needs. */
export const integrityAiSessionSelect = {
  status: true,
  finalScore: true,
  attentionScore: true,
  violations: true,
} as const

type AssessmentLike = {
  id: string
  status: string
  score?: number | null
  tabSwitchCount?: number | null
  duration?: number | null
  startedAt?: Date | string | null
  completedAt?: Date | string | null
}
type AiSessionLike = {
  status: string
  finalScore?: number | null
  attentionScore?: number | null
  violations?: unknown
}
export type IntegrityCandidateLike = {
  id: string
  skillMatch?: number | null
  assessments?: AssessmentLike[]
  interviews?: { aiSession?: AiSessionLike | null }[]
}

const COPY_ACTIONS = ['assessment_event_copy_attempt', 'assessment_event_right_click']

/**
 * Integrity reports for many candidates with one extra query (copy / right-click events).
 * Uses each candidate's most recent COMPLETED assessment and AI interview.
 */
export async function buildIntegrityReports(
  candidates: IntegrityCandidateLike[],
): Promise<Map<string, IntegrityReport>> {
  const picked = candidates.map((c) => ({
    c,
    assessment: (c.assessments ?? []).find((a) => a.status === 'COMPLETED') ?? null,
    aiSession: (c.interviews ?? []).map((i) => i.aiSession).find((s) => s?.status === 'completed') ?? null,
  }))

  const assessmentIds = picked.map((p) => p.assessment?.id).filter((x): x is string => !!x)
  const copyCounts = new Map<string, { copy: number; right: number }>()
  if (assessmentIds.length) {
    const events = await prisma.activityLog.findMany({
      where: {
        action: { in: COPY_ACTIONS },
        candidateId: { in: picked.filter((p) => p.assessment).map((p) => p.c.id) },
      },
      select: { action: true, details: true },
    })
    const wanted = new Set(assessmentIds)
    for (const e of events) {
      const id = (e.details as { assessmentId?: string } | null)?.assessmentId
      if (!id || !wanted.has(id)) continue
      const row = copyCounts.get(id) ?? { copy: 0, right: 0 }
      if (e.action === 'assessment_event_copy_attempt') row.copy++
      else row.right++
      copyCounts.set(id, row)
    }
  }

  const out = new Map<string, IntegrityReport>()
  for (const { c, assessment, aiSession } of picked) {
    const counts = assessment ? copyCounts.get(assessment.id) : undefined
    out.set(
      c.id,
      computeIntegrity({
        skillMatch: c.skillMatch,
        assessment: assessment && {
          ...assessment,
          copyAttempts: counts?.copy ?? 0,
          rightClicks: counts?.right ?? 0,
        },
        interview: aiSession && {
          status: aiSession.status,
          finalScore: aiSession.finalScore,
          attentionScore: aiSession.attentionScore,
          violations: Array.isArray(aiSession.violations) ? (aiSession.violations as IntegrityViolation[]) : [],
        },
      }),
    )
  }
  return out
}

/**
 * For list views: adds `integrity` to each candidate and drops the raw interview violations,
 * which can be hundreds of entries and are only needed to compute the score.
 */
export async function withIntegrity<T extends IntegrityCandidateLike>(
  candidates: T[],
): Promise<(Omit<T, 'interviews'> & { integrity: IntegrityReport })[]> {
  const reports = await buildIntegrityReports(candidates)
  return candidates.map(({ interviews: _drop, ...rest }) => ({
    ...(rest as Omit<T, 'interviews'>),
    integrity: reports.get(rest.id)!,
  }))
}

export async function buildIntegrityReport(candidate: IntegrityCandidateLike): Promise<IntegrityReport> {
  return (await buildIntegrityReports([candidate])).get(candidate.id)!
}
