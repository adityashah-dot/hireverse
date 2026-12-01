/**
 * Ranks a job's candidates into a shortlist.
 *
 * Fit score = weighted average of whatever evidence exists:
 *   resume match 30% · skills test 35% · AI interview 35%
 * (weights are re-normalised over the parts that are available, so a candidate with only a
 * resume match isn't punished for missing steps; `evidence` tells the recruiter how much is known).
 *
 * Integrity never changes the fit score, but flagged candidates sort below everyone else and are
 * never "recommended": the recruiter still sees them and decides.
 */
import type { IntegrityLevel } from '@/lib/integrity'

export type ScreeningStep = 'parsing' | 'screened' | 'test_sent' | 'test_done' | 'interview_done'

export interface ShortlistInput {
  id: string
  skillMatch?: number | null
  testScore?: number | null
  testStatus?: string | null
  interviewScore?: number | null
  integrityLevel?: IntegrityLevel | null
  integrityScore?: number | null
  parsed?: boolean
}

export interface ShortlistRow<T> {
  candidate: T
  rank: number
  fitScore: number | null
  evidence: number // 0–3 steps with a score
  step: ScreeningStep
  recommended: boolean
}

const WEIGHTS = { resume: 0.3, test: 0.35, interview: 0.35 }
export const RECOMMEND_FIT = 70

export function fitScore(c: Pick<ShortlistInput, 'skillMatch' | 'testScore' | 'interviewScore'>) {
  const parts: [number, number][] = []
  if (c.skillMatch != null) parts.push([c.skillMatch, WEIGHTS.resume])
  if (c.testScore != null) parts.push([c.testScore, WEIGHTS.test])
  if (c.interviewScore != null) parts.push([c.interviewScore, WEIGHTS.interview])
  if (!parts.length) return { score: null, evidence: 0 }
  const w = parts.reduce((s, [, wt]) => s + wt, 0)
  const score = Math.round(parts.reduce((s, [v, wt]) => s + v * wt, 0) / w)
  return { score, evidence: parts.length }
}

export function screeningStep(c: ShortlistInput): ScreeningStep {
  if (c.interviewScore != null) return 'interview_done'
  if (c.testScore != null && c.testStatus === 'COMPLETED') return 'test_done'
  if (c.testStatus && ['PREPARING', 'PENDING', 'IN_PROGRESS'].includes(c.testStatus)) return 'test_sent'
  return c.parsed === false ? 'parsing' : 'screened'
}

export function rankShortlist<T extends ShortlistInput>(candidates: T[]): ShortlistRow<T>[] {
  const rows = candidates.map((candidate) => {
    const { score, evidence } = fitScore(candidate)
    const step = screeningStep(candidate)
    const flagged = candidate.integrityLevel === 'flagged'
    const recommended =
      !flagged && score != null && score >= RECOMMEND_FIT && (step === 'test_done' || step === 'interview_done')
    return { candidate, rank: 0, fitScore: score, evidence, step, recommended }
  })

  rows.sort((a, b) => {
    const fa = a.candidate.integrityLevel === 'flagged' ? 1 : 0
    const fb = b.candidate.integrityLevel === 'flagged' ? 1 : 0
    if (fa !== fb) return fa - fb
    if ((a.fitScore ?? -1) !== (b.fitScore ?? -1)) return (b.fitScore ?? -1) - (a.fitScore ?? -1)
    if (a.evidence !== b.evidence) return b.evidence - a.evidence
    return (b.candidate.integrityScore ?? 0) - (a.candidate.integrityScore ?? 0)
  })
  rows.forEach((r, i) => (r.rank = i + 1))
  return rows
}
