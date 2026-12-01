import { describe, it, expect } from 'vitest'
import { fitScore, rankShortlist, screeningStep } from '@/lib/shortlist'

describe('fitScore', () => {
  it('re-normalises over available evidence', () => {
    expect(fitScore({ skillMatch: 80 })).toEqual({ score: 80, evidence: 1 })
    expect(fitScore({ skillMatch: 60, testScore: 80, interviewScore: 100 })).toEqual({ score: 81, evidence: 3 })
    expect(fitScore({})).toEqual({ score: null, evidence: 0 })
  })
})

describe('screeningStep', () => {
  it('reports the furthest step reached', () => {
    expect(screeningStep({ id: 'a', parsed: false })).toBe('parsing')
    expect(screeningStep({ id: 'a', skillMatch: 50 })).toBe('screened')
    expect(screeningStep({ id: 'a', testStatus: 'PENDING' })).toBe('test_sent')
    expect(screeningStep({ id: 'a', testStatus: 'COMPLETED', testScore: 70 })).toBe('test_done')
    expect(screeningStep({ id: 'a', testStatus: 'COMPLETED', testScore: 70, interviewScore: 60 })).toBe('interview_done')
  })
})

describe('rankShortlist', () => {
  it('ranks by fit, puts flagged last and never recommends them', () => {
    const rows = rankShortlist([
      { id: 'low', skillMatch: 50, testStatus: 'COMPLETED', testScore: 50, integrityLevel: 'clean' },
      { id: 'cheat', skillMatch: 95, testStatus: 'COMPLETED', testScore: 98, integrityLevel: 'flagged' },
      { id: 'best', skillMatch: 85, testStatus: 'COMPLETED', testScore: 90, integrityLevel: 'clean' },
      { id: 'resumeOnly', skillMatch: 90, integrityLevel: 'pending' },
    ])
    expect(rows.map((r) => r.candidate.id)).toEqual(['resumeOnly', 'best', 'low', 'cheat'])
    expect(rows.map((r) => r.rank)).toEqual([1, 2, 3, 4])
    expect(rows.find((r) => r.candidate.id === 'best')!.recommended).toBe(true)
    expect(rows.find((r) => r.candidate.id === 'cheat')!.recommended).toBe(false)
    // Not recommended until it has been tested, however good the resume
    expect(rows.find((r) => r.candidate.id === 'resumeOnly')!.recommended).toBe(false)
  })
})
