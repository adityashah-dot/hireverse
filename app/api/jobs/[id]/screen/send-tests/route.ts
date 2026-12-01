import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { sendTestsToCandidates } from '@/lib/screening'
import { revalidateTag } from 'next/cache'
import { z } from 'zod'

// The first send for a job generates its question set with AI (~20–40s); later sends reuse it.
export const maxDuration = 120

const schema = z.object({
  candidateIds: z.array(z.string()).min(1).max(200),
  questionCount: z.number().int().min(5).max(40).optional(),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { candidateIds, questionCount } = schema.parse(await req.json())
    const result = await sendTestsToCandidates({
      jobId: id,
      companyId: user.companyId,
      candidateIds,
      questionCount,
      userId: user.id,
    })
    ;(revalidateTag as any)(`candidates-${user.companyId}`)
    for (const r of result.results) if (r.status === 'sent') (revalidateTag as any)(`candidate-${r.candidateId}`)

    return NextResponse.json({ data: result })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }
    const message = (error as Error).message
    if (message === 'Job not found') return NextResponse.json({ error: message }, { status: 404 })
    console.error('Screen send-tests error:', error)
    return NextResponse.json({ error: message || 'Failed to send tests' }, { status: 500 })
  }
}
