/**
 * WhatsApp Cloud API (Meta). Sends pre-approved template messages, which is what Meta requires
 * for messages a business starts. Env:
 *   WHATSAPP_TOKEN            permanent system-user access token
 *   WHATSAPP_PHONE_NUMBER_ID  from WhatsApp Manager > API setup
 *   WHATSAPP_TEMPLATE_ASSESSMENT  approved template name (default: assessment_invite)
 *   WHATSAPP_TEMPLATE_LANG    template language code (default: en)
 *
 * The assessment template body must have exactly 5 variables, in this order:
 *   Hi {{1}}, {{2}} has invited you to a skills test for the {{3}} role.
 *   Take it here: {{4}}
 *   The link works once and expires on {{5}}.
 */

const GRAPH_VERSION = 'v21.0'

export function whatsappConfigured() {
  return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)
}

/**
 * Normalises a phone number to WhatsApp's format: country code + number, digits only.
 * Numbers without a country code are treated as Indian (+91). Returns null if it can't be a mobile number.
 */
export function normalizePhone(raw: string | null | undefined, defaultCountry = '91'): string | null {
  if (!raw) return null
  const hasPlus = raw.trim().startsWith('+')
  let d = raw.replace(/\D/g, '')
  if (!d) return null
  if (hasPlus) return d.length >= 10 && d.length <= 15 ? d : null
  if (d.startsWith('00')) d = d.slice(2)
  else if (d.length === 11 && d.startsWith('0')) d = defaultCountry + d.slice(1)
  if (d.length === 10) {
    if (defaultCountry === '91' && !/^[6-9]/.test(d)) return null
    d = defaultCountry + d
  }
  return d.length >= 11 && d.length <= 15 ? d : null
}

/** A wa.me link that opens WhatsApp with the message typed in, for sending by hand. */
export function clickToChatLink(phone: string | null, text: string) {
  const p = normalizePhone(phone)
  return `https://wa.me/${p ?? ''}?text=${encodeURIComponent(text)}`
}

export async function sendWhatsAppTemplate(to: string, template: string, params: string[], lang = process.env.WHATSAPP_TEMPLATE_LANG || 'en') {
  if (!whatsappConfigured()) throw new Error('WhatsApp is not set up')
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: template,
        language: { code: lang },
        components: [{ type: 'body', parameters: params.map((text) => ({ type: 'text', text: text.slice(0, 1000) })) }],
      },
    }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.error?.message || `WhatsApp send failed (${res.status})`)
  return json?.messages?.[0]?.id as string | undefined
}

export function sendAssessmentInviteWhatsApp(input: {
  phone: string | null
  candidateName: string
  companyName: string
  jobTitle: string
  url: string
  expiresAt: Date
}) {
  const to = normalizePhone(input.phone)
  if (!to) throw new Error('No valid mobile number')
  const expires = input.expiresAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  return sendWhatsAppTemplate(to, process.env.WHATSAPP_TEMPLATE_ASSESSMENT || 'assessment_invite', [
    input.candidateName.split(' ')[0] || input.candidateName,
    input.companyName,
    input.jobTitle,
    input.url,
    expires,
  ])
}
