import { prisma } from '@/lib/prisma'
import { FREE_SIGNUP_CREDITS } from '@/lib/billing/packs'

/**
 * URL-safe, unique company slug (used for /careers/[slug]).
 * A base-36 timestamp suffix avoids collisions between companies with the same name.
 */
export function makeCompanySlug(name: string): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40) || 'company'
  return `${base}-${Date.now().toString(36)}`
}

/** Creates a company with default settings and its free credits. Used by email and OAuth sign-up. */
export function createCompanyWithSettings(name: string) {
  return prisma.company.create({
    data: {
      name,
      slug: makeCompanySlug(name),
      credits: FREE_SIGNUP_CREDITS,
      settings: { create: {} },
      creditTransactions: {
        create: { delta: FREE_SIGNUP_CREDITS, balanceAfter: FREE_SIGNUP_CREDITS, reason: 'signup_bonus' },
      },
    },
  })
}
