// Demo candidates for the integrity score (clean / needs review / flagged), added to the seed company.
// Add:    node scripts/seed-integrity-demo.cjs
// Remove: node scripts/seed-integrity-demo.cjs cleanup
const { PrismaClient } = require('@prisma/client')
const p = new PrismaClient()
const TAG = 'integrity-demo'
;(async () => {
  const company = await p.company.findUnique({ where: { slug: 'acme-corp' } })
  const job = await p.job.findFirst({ where: { companyId: company.id } })
  const demo = await p.candidate.findMany({ where: { source: TAG }, select: { id: true } })
  const ids = demo.map((d) => d.id)
  if (ids.length) {
    await p.activityLog.deleteMany({ where: { candidateId: { in: ids } } })
    await p.assessment.deleteMany({ where: { candidateId: { in: ids } } })
    await p.interview.deleteMany({ where: { candidateId: { in: ids } } }) // cascades aiSession
    await p.candidate.deleteMany({ where: { id: { in: ids } } })
  }
  if (process.argv[2] === 'cleanup') { console.log('cleaned', ids.length); return p.$disconnect() }

  const now = Date.now()
  const iso = (minAgo) => new Date(now - minAgo * 60000).toISOString()
  const people = [
    { name: 'Priya Sharma', skill: 82, test: { score: 78, tabs: 0, mins: 24 }, iv: { score: 76, att: 94, v: [] } },
    { name: 'Arjun Mehta', skill: 74, test: { score: 85, tabs: 3, mins: 20, copies: 2 }, iv: { score: 61, att: 72, v: [
      ...Array.from({ length: 6 }, (_, i) => ({ type: 'looking_away', timestamp: iso(40 - i) })),
      { type: 'tab_switch', timestamp: iso(38) },
    ] } },
    { name: 'Rohan Verma', skill: 91, test: { score: 96, tabs: 7, mins: 4, copies: 5 }, iv: { score: 28, att: 48, v: [
      ...Array.from({ length: 5 }, (_, i) => ({ type: 'multiple_people_detected', timestamp: iso(30 - i) })),
      ...Array.from({ length: 9 }, (_, i) => ({ type: 'eyes_not_visible', timestamp: iso(33 - i) })),
      { type: 'tab_switch', timestamp: iso(31) }, { type: 'tab_switch', timestamp: iso(29) },
    ] } },
  ]
  for (const d of people) {
    const c = await p.candidate.create({ data: {
      name: d.name, email: d.name.toLowerCase().replace(' ', '.') + '@example.com', jobId: job.id,
      skillMatch: d.skill, matchingSkills: ['React', 'TypeScript'], missingSkills: [], stage: 'INTERVIEW', source: TAG,
    } })
    const a = await p.assessment.create({ data: {
      sessionToken: `${TAG}-${c.id}`, candidateId: c.id, jobId: job.id, questionIds: [], duration: 30,
      status: 'COMPLETED', score: d.test.score, tabSwitchCount: d.test.tabs, expiresAt: new Date(now + 86400000),
      startedAt: new Date(now - 90 * 60000), completedAt: new Date(now - (90 - d.test.mins) * 60000),
    } })
    for (let i = 0; i < (d.test.copies || 0); i++) {
      await p.activityLog.create({ data: { action: 'assessment_event_copy_attempt', candidateId: c.id, details: { assessmentId: a.id, type: 'copy_attempt' } } })
    }
    const iv = await p.interview.create({ data: {
      candidateId: c.id, jobId: job.id, title: `AI Interview: ${job.title}`, type: 'TECHNICAL',
      scheduledAt: new Date(now - 45 * 60000), status: 'COMPLETED',
    } })
    await p.aIInterviewSession.create({ data: {
      interviewId: iv.id, pySessionId: `${TAG}-${c.id}`, candidateName: d.name, candidateEmail: c.email, position: job.title,
      finalScore: d.iv.score, attentionScore: d.iv.att, violations: d.iv.v, status: 'completed', completedAt: new Date(now - 20 * 60000),
    } })
    console.log(d.name, c.id)
  }
  await p.$disconnect()
})().catch(async (e) => { console.error(e); await p.$disconnect(); process.exit(1) })
