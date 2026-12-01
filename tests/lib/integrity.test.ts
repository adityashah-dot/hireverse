import { describe, it, expect } from 'vitest'
import { computeIntegrity } from '@/lib/integrity'

const cleanTest = { status: 'COMPLETED', score: 70, tabSwitchCount: 0, duration: 30 }
const cleanInterview = { status: 'completed', finalScore: 72, attentionScore: 95, violations: [] }

describe('computeIntegrity', () => {
  it('is pending when no proctored step is completed', () => {
    const r = computeIntegrity({ skillMatch: 90, assessment: { status: 'PENDING' }, interview: null })
    expect(r.level).toBe('pending')
    expect(r.score).toBeNull()
    expect(r.checks.every((c) => !c.done)).toBe(true)
  })

  it('is clean with no signals', () => {
    const r = computeIntegrity({ skillMatch: 70, assessment: cleanTest, interview: cleanInterview })
    expect(r).toMatchObject({ score: 100, level: 'clean', flags: [] })
  })

  it('a single tab switch stays clean but is listed', () => {
    const r = computeIntegrity({ assessment: { ...cleanTest, tabSwitchCount: 1 } })
    expect(r.score).toBe(94)
    expect(r.level).toBe('clean')
    expect(r.flags[0].code).toBe('test_tab_switch')
  })

  it('caps tab-switch penalty and flags heavy switching', () => {
    const r = computeIntegrity({ assessment: { ...cleanTest, tabSwitchCount: 20 } })
    expect(r.flags[0].penalty).toBe(30)
    expect(r.flags[0].severity).toBe('high')
    expect(r.level).toBe('review')
  })

  it('flags a second person on camera with its first-seen time', () => {
    const r = computeIntegrity({
      interview: {
        ...cleanInterview,
        violations: [
          { type: 'multiple_people_detected', timestamp: '2026-11-28T10:05:00Z' },
          { type: 'multiple_people_detected', timestamp: '2026-11-28T10:04:00Z' },
          { type: 'looking_away', timestamp: '2026-11-28T10:01:00Z' },
        ],
      },
    })
    const f = r.flags.find((x) => x.code === 'interview_multiple_people')!
    expect(f.severity).toBe('high')
    expect(f.count).toBe(2)
    expect(f.firstSeenAt).toBe('2026-11-28T10:04:00Z')
    expect(r.level).toBe('review')
  })

  it('treats missing webcam data as a signal', () => {
    const r = computeIntegrity({ interview: { ...cleanInterview, attentionScore: null } })
    expect(r.flags.map((f) => f.code)).toContain('interview_no_webcam')
    expect(r.level).toBe('review')
  })

  it('penalises low attention proportionally', () => {
    const r = computeIntegrity({ interview: { ...cleanInterview, attentionScore: 45 } })
    const f = r.flags.find((x) => x.code === 'interview_low_attention')!
    expect(f.penalty).toBe(20)
    expect(f.severity).toBe('high')
  })

  it('catches a strong test with a weak interview (possible proxy test-taker)', () => {
    const r = computeIntegrity({
      assessment: { ...cleanTest, score: 95 },
      interview: { ...cleanInterview, finalScore: 25 },
    })
    expect(r.flags.map((f) => f.code)).toContain('consistency_test_vs_interview')
  })

  it('catches a resume that oversells tested skills', () => {
    const r = computeIntegrity({ skillMatch: 92, assessment: { ...cleanTest, score: 30 } })
    expect(r.flags.map((f) => f.code)).toContain('consistency_resume_vs_skills')
  })

  it('flags a very fast perfect test', () => {
    const r = computeIntegrity({
      assessment: {
        ...cleanTest,
        score: 100,
        startedAt: '2026-11-28T10:00:00Z',
        completedAt: '2026-11-28T10:03:00Z',
      },
    })
    expect(r.flags.map((f) => f.code)).toContain('test_too_fast')
  })

  it('marks many serious signals as flagged and never goes below 0', () => {
    const r = computeIntegrity({
      skillMatch: 95,
      assessment: { ...cleanTest, score: 90, tabSwitchCount: 12, copyAttempts: 9 },
      interview: {
        status: 'completed',
        finalScore: 20,
        attentionScore: 10,
        violations: Array.from({ length: 10 }, () => ({ type: 'multiple_people_detected' })).concat(
          Array.from({ length: 5 }, () => ({ type: 'tab_switch' })),
        ),
      },
    })
    expect(r.level).toBe('flagged')
    expect(r.score).toBe(0)
    // Sorted by penalty, biggest first
    expect(r.flags[0].penalty).toBeGreaterThanOrEqual(r.flags[r.flags.length - 1].penalty)
  })
})
