/**
 * Signed, expiring links that let a recruiter's client view a shortlist without an account.
 *
 * The token carries the job, the chosen candidate ids and an expiry, signed with HMAC-SHA256,
 * so nothing extra is stored in the database. A link can't be edited (to add candidates or
 * extend the expiry) without breaking the signature.
 *
 * Rotating SHORTLIST_SHARE_SECRET (or NEXTAUTH_SECRET if that's unset) revokes every link.
 */
import crypto from 'crypto'

export interface SharePayload {
  /** job id */
  j: string
  /** company id (re-checked on read so a token can't cross companies) */
  co: string
  /** candidate ids, in the order the recruiter chose */
  c: string[]
  /** expiry, unix seconds */
  e: number
  /** optional note from the recruiter, shown at the top */
  n?: string
}

export const MAX_SHARE_CANDIDATES = 25
export const MAX_SHARE_DAYS = 30

function secret() {
  const s = process.env.SHORTLIST_SHARE_SECRET || process.env.NEXTAUTH_SECRET
  if (!s) throw new Error('SHORTLIST_SHARE_SECRET or NEXTAUTH_SECRET must be set to share shortlists')
  return s
}

function sign(body: string) {
  return crypto.createHmac('sha256', secret()).update(body).digest('base64url')
}

export function createShareToken(p: Omit<SharePayload, 'e'> & { days: number }): { token: string; expiresAt: Date } {
  const days = Math.min(MAX_SHARE_DAYS, Math.max(1, Math.round(p.days)))
  const e = Math.floor(Date.now() / 1000) + days * 86400
  const payload: SharePayload = { j: p.j, co: p.co, c: p.c.slice(0, MAX_SHARE_CANDIDATES), e }
  if (p.n?.trim()) payload.n = p.n.trim().slice(0, 300)
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return { token: `${body}.${sign(body)}`, expiresAt: new Date(e * 1000) }
}

export type ShareTokenResult =
  | { ok: true; payload: SharePayload }
  | { ok: false; reason: 'invalid' | 'expired' }

export function readShareToken(token: string): ShareTokenResult {
  const [body, sig] = (token || '').split('.')
  if (!body || !sig) return { ok: false, reason: 'invalid' }
  const expected = sign(body)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { ok: false, reason: 'invalid' }
  let payload: SharePayload
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (!payload?.j || !payload?.co || !Array.isArray(payload.c) || typeof payload.e !== 'number') {
    return { ok: false, reason: 'invalid' }
  }
  if (payload.e * 1000 < Date.now()) return { ok: false, reason: 'expired' }
  return { ok: true, payload }
}
