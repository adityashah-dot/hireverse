/**
 * Startup check of environment variables. In production, missing essentials stop the server with
 * a clear message (better than a site that half-works); optional features just log what's off.
 */
type Check = { name: string; ok: boolean; why: string }

function looksWeak(v: string | undefined) {
  return !v || v.length < 24 || /change-?me|secret|password|example/i.test(v)
}

export function checkEnvironment() {
  const env = process.env
  const prod = env.NODE_ENV === 'production'

  const required: Check[] = [
    { name: 'DATABASE_URL', ok: !!env.DATABASE_URL, why: 'Postgres connection (Supabase pooler, port 6543)' },
    { name: 'NEXTAUTH_SECRET', ok: !looksWeak(env.NEXTAUTH_SECRET), why: 'a random 32+ character string (openssl rand -base64 32)' },
    { name: 'NEXTAUTH_URL', ok: !!env.NEXTAUTH_URL && (!prod || env.NEXTAUTH_URL.startsWith('https://')), why: 'your public https:// address' },
    { name: 'APP_URL', ok: !!env.APP_URL && (!prod || env.APP_URL.startsWith('https://')), why: 'your public https:// address, used in emailed links' },
    { name: 'GROQ_API_KEY', ok: !!env.GROQ_API_KEY, why: 'resume parsing, matching and test questions' },
  ]

  const optional: Check[] = [
    { name: 'Email (RESEND_API_KEY + EMAIL_FROM, or GMAIL_USER + GMAIL_APP_PASSWORD)', ok: !!(env.RESEND_API_KEY && env.EMAIL_FROM) || !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD), why: 'without it, no emails are sent' },
    { name: 'Payments (RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET)', ok: !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET), why: 'credit packs cannot be bought' },
    { name: 'RAZORPAY_WEBHOOK_SECRET', ok: !env.RAZORPAY_KEY_ID || !!env.RAZORPAY_WEBHOOK_SECRET, why: 'credits are only added while the buyer keeps the tab open' },
    { name: 'WhatsApp (WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID)', ok: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID), why: 'test links go by email and one-tap wa.me links only' },
    { name: 'AI interview (AI_INTERVIEW_SERVICE_URL + AI_SERVICE_AUTH_SECRET + AI_INTERVIEW_WEBHOOK_SECRET)', ok: !!(env.AI_INTERVIEW_SERVICE_URL && env.AI_SERVICE_AUTH_SECRET && env.AI_INTERVIEW_WEBHOOK_SECRET), why: 'AI voice interviews are unavailable' },
    { name: 'REDIS_URL', ok: !!env.REDIS_URL, why: 'background jobs run inline after each request (fine to start with)' },
  ]

  const missing = required.filter((c) => !c.ok)
  const off = optional.filter((c) => !c.ok)

  if (off.length) {
    console.warn(
      '[HireVerse] Optional features not configured:\n' + off.map((c) => `  - ${c.name}: ${c.why}`).join('\n'),
    )
  }
  if (missing.length) {
    const msg = '[HireVerse] Missing or weak environment variables:\n' + missing.map((c) => `  - ${c.name}: ${c.why}`).join('\n')
    if (prod) throw new Error(msg)
    console.warn(msg)
  }
  return { missing: missing.map((c) => c.name), off: off.map((c) => c.name) }
}
