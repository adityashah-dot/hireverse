/**
 * Razorpay: orders, signature checks and payment fulfilment.
 * Uses the REST API directly (no SDK). Env: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET.
 * Use rzp_test_… keys while testing; switch to rzp_live_… keys to take real money.
 */
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { addCredits } from '@/lib/billing/credits'

export function razorpayConfigured() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
}

export function razorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID || null
}

export async function createRazorpayOrder(input: { amountPaise: number; receipt: string; notes: Record<string, string> }) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: input.amountPaise, currency: 'INR', receipt: input.receipt, notes: input.notes }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.id) {
    throw new Error(json?.error?.description || `Razorpay order failed (${res.status})`)
  }
  return json as { id: string; amount: number; currency: string }
}

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a || '')
  const y = Buffer.from(b || '')
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

/** Checks the signature Razorpay Checkout returns to the browser after a successful payment. */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string, secret = process.env.RAZORPAY_KEY_SECRET || '') {
  if (!secret) return false
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
  return safeEqualHex(expected, signature)
}

/** Checks the X-Razorpay-Signature header on webhooks (HMAC of the raw body). */
export function verifyWebhookSignature(rawBody: string, signature: string, secret = process.env.RAZORPAY_WEBHOOK_SECRET || '') {
  if (!secret) return false
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  return safeEqualHex(expected, signature)
}

/**
 * Marks a payment PAID and adds its credits exactly once. Safe to call from both the checkout
 * callback and the webhook, in any order, any number of times.
 */
export async function fulfilPayment(orderId: string, paymentId: string, paidAmountPaise?: number) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { razorpayOrderId: orderId } })
    if (!payment) return { ok: false as const, reason: 'unknown_order' }
    if (paidAmountPaise != null && paidAmountPaise !== payment.amountPaise) {
      return { ok: false as const, reason: 'amount_mismatch' }
    }
    const { count } = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: 'PAID' } },
      data: { status: 'PAID', razorpayPaymentId: paymentId, paidAt: new Date() },
    })
    if (!count) {
      const credits = (await tx.company.findUnique({ where: { id: payment.companyId }, select: { credits: true } }))?.credits ?? 0
      return { ok: true as const, alreadyPaid: true, credits, payment }
    }
    const credits = await addCredits(
      payment.companyId,
      payment.credits,
      { reason: 'purchase', paymentId: payment.id, note: `${payment.packId} pack` },
      tx,
    )
    return { ok: true as const, alreadyPaid: false, credits, payment }
  })
}
