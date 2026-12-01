import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { fulfilPayment, verifyCheckoutSignature } from '@/lib/billing/razorpay'
import { z } from 'zod'

const schema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
})

/** Called by the Billing page after Razorpay Checkout succeeds. Adds the credits once. */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = schema.parse(await req.json())
    if (!verifyCheckoutSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
      return NextResponse.json({ error: 'Payment could not be verified' }, { status: 400 })
    }

    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: body.razorpay_order_id },
      select: { companyId: true },
    })
    if (!payment || payment.companyId !== user.companyId) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
    }

    const result = await fulfilPayment(body.razorpay_order_id, body.razorpay_payment_id)
    if (!result.ok) return NextResponse.json({ error: 'Payment could not be applied' }, { status: 400 })

    return NextResponse.json({ data: { credits: result.credits, added: result.payment.credits } })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid payment response' }, { status: 400 })
    console.error('Billing verify error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
