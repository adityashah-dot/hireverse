import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { screenResumeFile, MAX_RESUME_BYTES } from '@/lib/screening'
import { revalidateTag } from 'next/cache'

// Parsing + AI matching takes a few seconds per resume; the page uploads one file per request.
export const maxDuration = 60

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const job = await prisma.job.findFirst({ where: { id, companyId: user.companyId }, select: { id: true, companyId: true } })
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    const form = await req.formData()
    const file = form.get('file')
    if (!(file instanceof File)) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    if (file.size > MAX_RESUME_BYTES) {
      return NextResponse.json({ status: 'error', error: 'File is larger than 10 MB' }, { status: 413 })
    }

    const result = await screenResumeFile(
      job,
      { name: file.name, buffer: Buffer.from(await file.arrayBuffer()) },
      user.id,
    )
    if (result.status === 'created') {
      ;(revalidateTag as any)(`candidates-${user.companyId}`)
    }
    const status = result.status !== 'error' ? 200 : result.code === 'no_credits' ? 402 : 422
    return NextResponse.json(result, { status })
  } catch (error) {
    console.error('Screen upload error:', error)
    return NextResponse.json({ status: 'error', error: 'Processing failed. Please try again.' }, { status: 500 })
  }
}
