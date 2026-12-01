/**
 * Candidate integrity score.
 *
 * One 0–100 number (higher = more trustworthy) that combines every proctoring signal HireVerse
 * collects: skills-test tab switches and copy attempts, AI-interview webcam checks (a second
 * person, no face, looking away), interview tab switches, and consistency between resume, test
 * and interview results.
 *
 * Pure function: no database access, so it is cheap to run on read and easy to unit-test.
 * The score is evidence for a human reviewer, never an automatic rejection.
 */

export type IntegrityLevel = 'clean' | 'review' | 'flagged' | 'pending'
export type FlagSeverity = 'low' | 'medium' | 'high'
export type FlagSource = 'test' | 'interview' | 'consistency'

export interface IntegrityFlag {
  code: string
  source: FlagSource
  severity: FlagSeverity
  title: string
  detail: string
  penalty: number
  count?: number
  firstSeenAt?: string | null
}

export interface IntegrityCheck {
  key: 'test' | 'interview'
  label: string
  done: boolean
}

export interface IntegrityReport {
  score: number | null
  level: IntegrityLevel
  label: string
  summary: string
  flags: IntegrityFlag[]
  checks: IntegrityCheck[]
}

export interface IntegrityViolation {
  type?: string | null
  timestamp?: string | null
}

export interface IntegrityInput {
  skillMatch?: number | null
  assessment?: {
    status: string
    score?: number | null
    tabSwitchCount?: number | null
    /** minutes allowed */
    duration?: number | null
    startedAt?: Date | string | null
    completedAt?: Date | string | null
    copyAttempts?: number
    rightClicks?: number
  } | null
  interview?: {
    status: string
    finalScore?: number | null
    /** 0–100, share of sampled webcam frames where the candidate was attentive. null = no webcam data */
    attentionScore?: number | null
    violations?: IntegrityViolation[] | null
  } | null
}

// Webcam frames are checked about every 3 seconds, so each violation is one ~3s observation.
const SECONDS_PER_FRAME_CHECK = 3

const LEVEL_LABEL: Record<IntegrityLevel, string> = {
  clean: 'No concerns',
  review: 'Needs review',
  flagged: 'Flagged',
  pending: 'Not checked yet',
}

function clampScore(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)))
}

function countByType(violations: IntegrityViolation[], types: string[]) {
  const hits = violations.filter((v) => v?.type && types.includes(v.type))
  const first = hits
    .map((v) => v.timestamp)
    .filter((t): t is string => !!t)
    .sort()[0] ?? null
  return { count: hits.length, firstSeenAt: first }
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

function toTime(d: Date | string | null | undefined) {
  if (!d) return null
  const t = new Date(d).getTime()
  return Number.isFinite(t) ? t : null
}

export function computeIntegrity(input: IntegrityInput): IntegrityReport {
  const flags: IntegrityFlag[] = []
  const a = input.assessment?.status === 'COMPLETED' ? input.assessment : null
  const iv = input.interview?.status === 'completed' ? input.interview : null

  const checks: IntegrityCheck[] = [
    { key: 'test', label: 'Proctored skills test', done: !!a },
    { key: 'interview', label: 'AI interview with webcam', done: !!iv },
  ]

  // ── Skills test ────────────────────────────────────────────────
  if (a) {
    const tabs = Math.max(0, a.tabSwitchCount ?? 0)
    if (tabs > 0) {
      flags.push({
        code: 'test_tab_switch',
        source: 'test',
        severity: tabs >= 5 ? 'high' : tabs >= 2 ? 'medium' : 'low',
        title: `Left the test ${plural(tabs, 'time')}`,
        detail: 'Switched tabs or windows during the skills test. Answers may have been looked up.',
        penalty: Math.min(30, tabs * 6),
        count: tabs,
      })
    }

    const copies = Math.max(0, (a.copyAttempts ?? 0) + (a.rightClicks ?? 0))
    if (copies > 0) {
      flags.push({
        code: 'test_copy_attempt',
        source: 'test',
        severity: copies >= 3 ? 'medium' : 'low',
        title: `Tried to copy ${plural(copies, 'time')}`,
        detail: 'Tried to copy question text or open the right-click menu (both were blocked).',
        penalty: Math.min(10, copies * 2),
        count: copies,
      })
    }

    const start = toTime(a.startedAt)
    const end = toTime(a.completedAt)
    const allowedMs = (a.duration ?? 0) * 60_000
    if (start && end && allowedMs > 0 && (a.score ?? 0) >= 80) {
      const used = (end - start) / allowedMs
      if (used > 0 && used < 0.2) {
        const mins = Math.max(1, Math.round((end - start) / 60_000))
        flags.push({
          code: 'test_too_fast',
          source: 'test',
          severity: 'medium',
          title: 'Very fast, very high score',
          detail: `Scored ${a.score}% in about ${plural(mins, 'minute')} of the ${a.duration} allowed. Possible prior access to the answers.`,
          penalty: 10,
        })
      }
    }
  }

  // ── AI interview (webcam + browser) ───────────────────────────
  if (iv) {
    const violations = Array.isArray(iv.violations) ? iv.violations : []

    const people = countByType(violations, ['multiple_people_detected'])
    if (people.count > 0) {
      flags.push({
        code: 'interview_multiple_people',
        source: 'interview',
        severity: people.count >= 2 ? 'high' : 'medium',
        title: people.count >= 2 ? 'Another person on camera' : 'Possible second person on camera',
        detail:
          people.count >= 2
            ? `A second person was seen in ${plural(people.count, 'webcam check')} (about ${people.count * SECONDS_PER_FRAME_CHECK}s in total). Someone may have been helping.`
            : 'A second person was seen once. It could be someone walking past; check the recording if you have it.',
        penalty: people.count >= 2 ? Math.min(35, 20 + (people.count - 2) * 3) : 10,
        count: people.count,
        firstSeenAt: people.firstSeenAt,
      })
    }

    const tabs = countByType(violations, ['tab_switch', 'window_blur'])
    if (tabs.count > 0) {
      flags.push({
        code: 'interview_tab_switch',
        source: 'interview',
        severity: tabs.count >= 3 ? 'high' : 'medium',
        title: `Left the interview ${plural(tabs.count, 'time')}`,
        detail: 'Switched to another tab or app while answering. Answers may have been read from somewhere else.',
        penalty: Math.min(25, tabs.count * 6),
        count: tabs.count,
        firstSeenAt: tabs.firstSeenAt,
      })
    }

    if (iv.attentionScore == null) {
      flags.push({
        code: 'interview_no_webcam',
        source: 'interview',
        severity: 'medium',
        title: 'No webcam data',
        detail: 'The camera was off or no frames reached HireVerse, so the interview could not be watched.',
        penalty: 15,
      })
    } else {
      const attention = Math.max(0, Math.min(100, Number(iv.attentionScore)))
      if (attention < 85) {
        const away = countByType(violations, ['looking_away', 'eyes_not_visible', 'torso_turned', 'no_face'])
        flags.push({
          code: 'interview_low_attention',
          source: 'interview',
          severity: attention < 50 ? 'high' : attention < 70 ? 'medium' : 'low',
          title: `Looked away often (attention ${Math.round(attention)}%)`,
          detail:
            `Was facing the screen in only ${Math.round(attention)}% of webcam checks` +
            (away.count ? `; looked away, down or out of frame in ${plural(away.count, 'check')}.` : '.') +
            ' May have been reading answers off-screen.',
          penalty: Math.min(25, Math.round((85 - attention) * 0.5)),
          count: away.count || undefined,
          firstSeenAt: away.firstSeenAt,
        })
      }
    }
  }

  // ── Consistency between steps ─────────────────────────────────
  const testScore = a?.score ?? null
  const interviewScore = iv?.finalScore ?? null
  if (testScore != null && interviewScore != null && testScore >= 80 && interviewScore < 40) {
    flags.push({
      code: 'consistency_test_vs_interview',
      source: 'consistency',
      severity: 'high',
      title: 'Strong test, weak interview',
      detail: `Scored ${testScore}% on the written test but ${Math.round(interviewScore)}/100 when answering out loud. Check that the candidate took the test themselves.`,
      penalty: 15,
    })
  }
  const skillMatch = input.skillMatch ?? null
  const bestTested = Math.max(testScore ?? -1, interviewScore ?? -1)
  if (skillMatch != null && skillMatch >= 80 && bestTested >= 0 && bestTested < 40) {
    flags.push({
      code: 'consistency_resume_vs_skills',
      source: 'consistency',
      severity: 'medium',
      title: "Resume doesn't match tested skills",
      detail: `The resume matches ${skillMatch}% of the role, but the best tested score was ${Math.round(bestTested)}. The resume may be exaggerated or AI-polished.`,
      penalty: 10,
    })
  }

  // ── Result ────────────────────────────────────────────────────
  flags.sort((x, y) => y.penalty - x.penalty)

  if (!a && !iv) {
    return {
      score: null,
      level: 'pending',
      label: LEVEL_LABEL.pending,
      summary: 'Send a skills test or an AI interview to check this candidate.',
      flags,
      checks,
    }
  }

  const score = clampScore(100 - flags.reduce((s, f) => s + f.penalty, 0))
  const highs = flags.filter((f) => f.severity === 'high').length
  let level: IntegrityLevel = 'clean'
  const mediums = flags.filter((f) => f.severity === 'medium').length
  if (score < 50 || highs >= 2) level = 'flagged'
  else if (score < 80 || highs + mediums >= 1) level = 'review'

  const done = checks.filter((c) => c.done).length
  const summary =
    level === 'clean'
      ? flags.length
        ? `Minor signals only across ${plural(done, 'check')}.`
        : `Nothing unusual found across ${plural(done, 'check')}.`
      : `${plural(flags.length, 'signal')} to look at before you decide.`

  return { score, level, label: LEVEL_LABEL[level], summary, flags, checks }
}
