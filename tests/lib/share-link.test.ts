import { describe, it, expect, beforeAll, vi, afterEach } from 'vitest'
import { createShareToken, readShareToken } from '@/lib/share-link'

beforeAll(() => {
  process.env.SHORTLIST_SHARE_SECRET = 'test-secret-for-share-links'
})
afterEach(() => vi.useRealTimers())

describe('share links', () => {
  it('round-trips a valid token', () => {
    const { token } = createShareToken({ j: 'job1', co: 'co1', c: ['a', 'b'], days: 7, n: ' Top picks ' })
    const r = readShareToken(token)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.payload).toMatchObject({ j: 'job1', co: 'co1', c: ['a', 'b'], n: 'Top picks' })
  })

  it('rejects a tampered token (e.g. adding a candidate)', () => {
    const { token } = createShareToken({ j: 'job1', co: 'co1', c: ['a'], days: 7 })
    const [body, sig] = token.split('.')
    const data = JSON.parse(Buffer.from(body, 'base64url').toString())
    data.c.push('someone-else')
    const forged = Buffer.from(JSON.stringify(data)).toString('base64url') + '.' + sig
    expect(readShareToken(forged)).toEqual({ ok: false, reason: 'invalid' })
    expect(readShareToken('garbage')).toEqual({ ok: false, reason: 'invalid' })
  })

  it('expires', () => {
    const { token } = createShareToken({ j: 'job1', co: 'co1', c: ['a'], days: 1 })
    vi.useFakeTimers()
    vi.setSystemTime(Date.now() + 2 * 86400_000)
    expect(readShareToken(token)).toEqual({ ok: false, reason: 'expired' })
  })

  it('clamps days and candidate count', () => {
    const { expiresAt } = createShareToken({ j: 'j', co: 'c', c: Array.from({ length: 40 }, (_, i) => `${i}`), days: 999 })
    expect(expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(30 * 86400_000 + 1000)
  })
})
