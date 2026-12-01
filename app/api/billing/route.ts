import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { CREDIT_PACKS } from '@/lib/billing/packs'
import { razorpayConfigured, razorpayKeyId } from '@/lib/billing/razorpay'

/** Balance, packs, and recent credit history for the Billing page. */
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const since = new Date(Date.now() - 30 * 86400_000)
    const [company, history, payments, usedLast30] = await Promise.all([
      prisma.company.findUnique({ where: { id: user.companyId }, select: { credits: true, name: true } }),
      prisma.creditTransaction.findMany({
        where: { companyId: user.companyId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.payment.findMany({
        where: { companyId: user.companyId, status: 'PAID' },
        orderBy: { paidAt: 'desc' },
        take: 20,
        select: { id: true, packId: true, credits: true, amountPaise: true, razorpayPaymentId: true, paidAt: true },
      }),
      prisma.creditTransaction.aggregate({
        where: { companyId: user.companyId, reason: 'resume_parsed', createdAt: { gte: since } },
        _sum: { delta: true },
      }),
    ])

    return NextResponse.json({
      data: {
        credits: company?.credits ?? 0,
        usedLast30Days: Math.abs(usedLast30._sum.delta ?? 0),
        packs: CREDIT_PACKS,
        history,
        payments,
        checkout: { configured: razorpayConfigured(), keyId: razorpayKeyId() },
      },
    })
  } catch (error) {
    console.error('Billing GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
