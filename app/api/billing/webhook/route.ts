import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { fulfilPayment, verifyWebhookSignature } from '@/lib/billing/razorpay'

/**
 * Razorpay webhook (public; authenticated by its signature). Adds credits even if the buyer
 * closed the tab before the Billing page could confirm. Subscribe to: payment.captured, payment.failed.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text()
  const signature = req.headers.get('x-razorpay-signature') || ''
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    const event = JSON.parse(raw)
    const p = event?.payload?.payment?.entity
    if (!p?.order_id) return NextResponse.json({ ok: true, ignored: true })

    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      const result = await fulfilPayment(p.order_id, p.id, typeof p.amount === 'number' ? p.amount : undefined)
      if (!result.ok) console.warn('[Razorpay webhook] not applied:', result.reason, p.order_id)
    } else if (event.event === 'payment.failed') {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: p.order_id, status: 'CREATED' },
        data: { status: 'FAILED' },
      })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Razorpay webhook error:', error)
    // A 500 makes Razorpay retry later
    return NextResponse.json({ error: 'Webhook failed' }, { status: 500 })
  }
}
