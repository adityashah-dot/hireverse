import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { createShareToken, MAX_SHARE_CANDIDATES, MAX_SHARE_DAYS } from '@/lib/share-link'
import { z } from 'zod'

const schema = z.object({
  candidateIds: z.array(z.string()).min(1).max(MAX_SHARE_CANDIDATES),
  days: z.number().int().min(1).max(MAX_SHARE_DAYS).default(14),
  note: z.string().max(300).optional(),
})

/** Create a read-only, expiring link to a shortlist that a client can open without an account. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { candidateIds, days, note } = schema.parse(await req.json())
    const job = await prisma.job.findFirst({ where: { id, companyId: user.companyId }, select: { id: true } })
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    // Only candidates that really belong to this job make it into the link
    const valid = await prisma.candidate.findMany({
      where: { id: { in: candidateIds }, jobId: id },
      select: { id: true },
    })
    const validIds = new Set(valid.map((c) => c.id))
    const ordered = candidateIds.filter((c) => validIds.has(c))
    if (!ordered.length) return NextResponse.json({ error: 'None of those candidates are in this job' }, { status: 400 })

    const { token, expiresAt } = createShareToken({ j: id, co: user.companyId, c: ordered, days, n: note })
    const appUrl = process.env.APP_URL || process.env.NEXTAUTH_URL || ''
    const url = `${appUrl}/shortlist/${token}`

    await prisma.activityLog.create({
      data: {
        action: 'shortlist_shared',
        userId: user.id,
        details: { jobId: id, candidateCount: ordered.length, expiresAt } as any,
      },
    })

    return NextResponse.json({ data: { url, expiresAt, candidateCount: ordered.length } })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    console.error('Share shortlist error:', error)
    return NextResponse.json({ error: 'Could not create the link' }, { status: 500 })
  }
}
