import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const department = searchParams.get('department')
    const location = searchParams.get('location')
    const employmentType = searchParams.get('employmentType')
    const experienceLevel = searchParams.get('experienceLevel')
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1)
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20') || 20))

    // Jobs are only ever listed per company (its careers page). Never list every tenant's jobs together.
    const companySlug = searchParams.get('company')
    if (!companySlug) {
      return NextResponse.json({ error: 'The "company" parameter is required' }, { status: 400 })
    }
    const company = await prisma.company.findUnique({
      where: { slug: companySlug },
      select: { id: true, name: true, slug: true, logo: true, website: true, industry: true },
    })
    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }

    const where: any = { status: 'ACTIVE', companyId: company.id }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { department: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (department) where.department = { contains: department, mode: 'insensitive' }
    if (location) where.location = { contains: location, mode: 'insensitive' }
    if (employmentType) where.employmentType = employmentType
    if (experienceLevel) where.experienceLevel = experienceLevel

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        select: {
          id: true,
          title: true,
          slug: true,
          applicationCode: true,
          department: true,
          location: true,
          locationType: true,
          employmentType: true,
          experienceLevel: true,
          salaryMin: true,
          salaryMax: true,
          salaryCurrency: true,
          skills: true,
          isRemote: true,
          applicationDeadline: true,
          publishedAt: true,
          description: true,
        },
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.job.count({ where }),
    ])

    const { id: _companyId, ...publicCompany } = company
    return NextResponse.json({
      data: jobs,
      company: publicCompany,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    })
  } catch (error) {
    console.error('Public jobs error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
