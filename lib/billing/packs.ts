/**
 * Credit packs sold through Razorpay. 1 credit = 1 resume parsed and scored by AI.
 * Edit prices here; amounts are in paise (₹1 = 100 paise) as Razorpay expects.
 */
export interface CreditPack {
  id: string
  name: string
  credits: number
  amountPaise: number
  popular?: boolean
}

export const FREE_SIGNUP_CREDITS = 25

export const CREDIT_PACKS: CreditPack[] = [
  { id: 'starter', name: 'Starter', credits: 10, amountPaise: 999_00 },
  { id: 'agency', name: 'Agency', credits: 100, amountPaise: 4_999_00, popular: true },
  { id: 'scale', name: 'Scale', credits: 500, amountPaise: 19_999_00 },
]

export function getPack(id: string) {
  return CREDIT_PACKS.find((p) => p.id === id) ?? null
}

export function rupees(paise: number) {
  return `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

export function perCredit(pack: CreditPack) {
  return Math.round(pack.amountPaise / 100 / pack.credits)
}
