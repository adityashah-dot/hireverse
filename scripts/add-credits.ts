/**
 * Manually add (or remove) credits for a company, e.g. for pilot agencies or UPI/bank-transfer payments.
 * The change is recorded in the company's credit history like any other transaction.
 *
 *   pnpm credits <admin-email | company-slug> <amount> "<note>"
 *   pnpm credits owner@agency.com 75 "Pilot top-up"
 *   pnpm credits acme-corp 100 "UPI ref 4012…, ₹4,999"
 *   pnpm credits acme-corp -5 "Correction"
 */
import { prisma } from '../lib/prisma'
import { addCredits, spendCredits } from '../lib/billing/credits'

async function main() {
  const [who, amountRaw, ...noteParts] = process.argv.slice(2)
  const amount = Number(amountRaw)
  const note = noteParts.join(' ').trim()
  if (!who || !Number.isInteger(amount) || amount === 0 || !note) {
    console.error('Usage: pnpm credits <admin-email | company-slug> <amount> "<note>"')
    process.exit(1)
  }

  const company = who.includes('@')
    ? (await prisma.user.findUnique({ where: { email: who.toLowerCase() }, select: { company: true } }))?.company
    : await prisma.company.findUnique({ where: { slug: who } })
  if (!company) {
    console.error(`No company found for "${who}"`)
    process.exit(1)
  }

  const balance =
    amount > 0
      ? await addCredits(company.id, amount, { reason: 'adjustment', note })
      : await spendCredits(company.id, -amount, { reason: 'adjustment', note })

  console.log(`${company.name}: ${amount > 0 ? '+' : ''}${amount} credits (${note}). New balance: ${balance}`)
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
