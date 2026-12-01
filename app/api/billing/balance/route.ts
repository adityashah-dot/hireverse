import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getCredits } from '@/lib/billing/credits'

/** Lightweight balance for the top-bar credits chip. */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ data: { credits: await getCredits(user.companyId) } })
}
