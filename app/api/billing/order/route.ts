import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { getPack } from '@/lib/billing/packs'
import { createRazorpayOrder, razorpayConfigured, razorpayKeyId } from '@/lib/billing/razorpay'
import { z } from 'zod'

const schema = z.object({ packId: z.string() })

/** Creates a Razorpay order for a credit pack. The price comes from the server, never the browser. */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!razorpayConfigured()) {
      return NextResponse.json(
        { error: 'Payments are not set up yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env.' },
        { status: 503 },
      )
    }

    const { packId } = schema.parse(await req.json())
    const pack = getPack(packId)
    if (!pack) return NextResponse.json({ error: 'Unknown pack' }, { status: 400 })

    const order = await createRazorpayOrder({
      amountPaise: pack.amountPaise,
      receipt: `hv_${Date.now().toString(36)}`,
      notes: { companyId: user.companyId, packId: pack.id, credits: String(pack.credits) },
    })

    await prisma.payment.create({
      data: {
        companyId: user.companyId,
        userId: user.id,
        packId: pack.id,
        credits: pack.credits,
        amountPaise: pack.amountPaise,
        razorpayOrderId: order.id,
      },
    })

    return NextResponse.json({
      data: {
        keyId: razorpayKeyId(),
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        pack,
        prefill: { name: user.name ?? '', email: user.email ?? '' },
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Choose a pack' }, { status: 400 })
    console.error('Billing order error:', error)
    return NextResponse.json({ error: (error as Error).message || 'Could not start checkout' }, { status: 502 })
  }
}
