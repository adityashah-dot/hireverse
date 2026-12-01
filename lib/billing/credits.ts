import { prisma } from '@/lib/prisma'

export class OutOfCreditsError extends Error {
  constructor() {
    super('Out of credits')
    this.name = 'OutOfCreditsError'
  }
}

/**
 * Spends credits atomically: the balance can never go below zero, even with many uploads at once.
 * Returns the new balance, or throws OutOfCreditsError.
 */
export async function spendCredits(
  companyId: string,
  amount: number,
  info: { reason: string; candidateId?: string; note?: string },
): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.company.updateMany({
      where: { id: companyId, credits: { gte: amount } },
      data: { credits: { decrement: amount } },
    })
    if (!count) throw new OutOfCreditsError()
    const { credits } = await tx.company.findUniqueOrThrow({ where: { id: companyId }, select: { credits: true } })
    await tx.creditTransaction.create({
      data: { companyId, delta: -amount, balanceAfter: credits, reason: info.reason, candidateId: info.candidateId, note: info.note },
    })
    return credits
  })
}

/** Adds credits (refunds, purchases, manual adjustments) and records why. */
export async function addCredits(
  companyId: string,
  amount: number,
  info: { reason: string; candidateId?: string; paymentId?: string; note?: string },
  tx: Pick<typeof prisma, 'company' | 'creditTransaction'> = prisma,
): Promise<number> {
  const { credits } = await tx.company.update({
    where: { id: companyId },
    data: { credits: { increment: amount } },
    select: { credits: true },
  })
  await tx.creditTransaction.create({
    data: { companyId, delta: amount, balanceAfter: credits, reason: info.reason, candidateId: info.candidateId, paymentId: info.paymentId, note: info.note },
  })
  return credits
}

export async function getCredits(companyId: string) {
  const c = await prisma.company.findUnique({ where: { id: companyId }, select: { credits: true } })
  return c?.credits ?? 0
}

/**
 * Parses a resume only if a credit can be paid for it; refunds the credit if parsing fails.
 * Returns 'parsed', or 'no_credits' so callers can keep the candidate and parse later.
 */
export async function chargeAndRun<T>(
  companyId: string,
  candidateId: string | undefined,
  run: () => Promise<T>,
): Promise<{ status: 'parsed'; result: T } | { status: 'no_credits' }> {
  try {
    await spendCredits(companyId, 1, { reason: 'resume_parsed', candidateId })
  } catch (e) {
    if (e instanceof OutOfCreditsError) return { status: 'no_credits' }
    throw e
  }
  try {
    return { status: 'parsed', result: await run() }
  } catch (e) {
    await addCredits(companyId, 1, { reason: 'refund', candidateId, note: 'Resume parsing failed' }).catch(() => {})
    throw e
  }
}
