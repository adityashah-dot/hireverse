import type { Metadata } from "next"
import { ClipboardCheck, ShieldCheck, ShieldAlert, ShieldX, ShieldQuestion, MapPin, Briefcase, Clock, Star } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { readShareToken } from "@/lib/share-link"
import { integrityAssessmentSelect, integrityAiSessionSelect, buildIntegrityReports } from "@/lib/integrity-data"
import { fitScore } from "@/lib/shortlist"
import { PrintButton } from "./print-button"

// Private, per-client page: never cache, never index.
export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Candidate shortlist",
  robots: { index: false, follow: false },
}

const LEVEL = {
  clean: { icon: ShieldCheck, cls: "bg-emerald-50 text-emerald-700 border-emerald-200", bar: "bg-emerald-500" },
  review: { icon: ShieldAlert, cls: "bg-amber-50 text-amber-700 border-amber-200", bar: "bg-amber-500" },
  flagged: { icon: ShieldX, cls: "bg-red-50 text-red-700 border-red-200", bar: "bg-red-500" },
  pending: { icon: ShieldQuestion, cls: "bg-slate-50 text-slate-600 border-slate-200", bar: "bg-slate-400" },
} as const

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="min-h-screen bg-[#f6f7f9] flex items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">{body}</p>
      </div>
    </main>
  )
}

function Score({ label, value, suffix = "%" }: { label: string; value: number | null | undefined; suffix?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="text-lg font-semibold tabular-nums text-slate-900">
        {value == null ? <span className="text-slate-400">—</span> : <>{Math.round(value)}<span className="text-xs font-normal text-slate-500">{suffix}</span></>}
      </p>
    </div>
  )
}

export default async function SharedShortlistPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const check = readShareToken(token)
  if (!check.ok) {
    return check.reason === "expired"
      ? <Message title="This link has expired" body="Ask your recruiter for a fresh link to the shortlist." />
      : <Message title="Link not valid" body="This shortlist link is incomplete or has been changed. Check you copied the whole link." />
  }
  const { j: jobId, co: companyId, c: ids, e, n: note } = check.payload

  const job = await prisma.job.findFirst({
    where: { id: jobId, companyId },
    select: { title: true, location: true, department: true, company: { select: { name: true } } },
  })
  if (!job) return <Message title="Shortlist unavailable" body="This role is no longer available." />

  const raw = await prisma.candidate.findMany({
    where: { id: { in: ids }, jobId },
    select: {
      id: true, name: true, location: true, skillMatch: true, matchingSkills: true, missingSkills: true,
      aiSummary: true, resumeParsed: true,
      experience: { orderBy: { startDate: "desc" }, take: 1, select: { title: true, company: true } },
      assessments: {
        where: { status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take: 1,
        select: { ...integrityAssessmentSelect, topicScores: true },
      },
      interviews: {
        where: { aiSession: { status: "completed" } },
        orderBy: { scheduledAt: "desc" },
        take: 1,
        select: { aiSession: { select: { ...integrityAiSessionSelect, overallStatus: true } } },
      },
    },
  })
  const reports = await buildIntegrityReports(raw)
  const byId = new Map(raw.map((c) => [c.id, c]))
  const candidates = ids.map((id) => byId.get(id)).filter((c): c is (typeof raw)[number] => !!c)

  const expires = new Date(e * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

  return (
    <main className="min-h-screen bg-[#f6f7f9] text-slate-900 print:bg-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm text-slate-500">{job.company.name} · Candidate shortlist</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{job.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              {job.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>}
              <span>{candidates.length} candidate{candidates.length === 1 ? "" : "s"}</span>
              <span className="inline-flex items-center gap-1 print:hidden"><Clock className="h-3.5 w-3.5" />Link valid until {expires}</span>
            </p>
          </div>
          <PrintButton />
        </header>

        {note && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
            {note}
          </div>
        )}

        <p className="mt-6 text-xs text-slate-500">
          Each candidate was screened by HireVerse: an AI resume match, a proctored skills test and, where shown, an AI
          voice interview with webcam checks. The integrity score shows how cleanly they completed those steps.
        </p>

        {/* Candidates */}
        <ol className="mt-6 space-y-4">
          {candidates.map((c, i) => {
            const a = c.assessments[0]
            const ai = c.interviews[0]?.aiSession
            const report = reports.get(c.id)!
            const L = LEVEL[report.level]
            const fit = fitScore({ skillMatch: c.skillMatch, testScore: a?.score ?? null, interviewScore: ai?.finalScore ?? null })
            const parsed = (c.resumeParsed ?? {}) as { totalYearsExperience?: number }
            const role = c.experience[0]
            const topics = Object.entries((a?.topicScores ?? {}) as Record<string, number>).slice(0, 6)
            return (
              <li key={c.id} className="break-inside-avoid rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 print:shadow-none">
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold">{c.name}</h2>
                      {fit.score != null && fit.score >= 70 && report.level !== "flagged" && (
                        <Star className="h-4 w-4 fill-emerald-500 text-emerald-500" aria-label="Strong match" />
                      )}
                    </div>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-slate-500">
                      {role && <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" />{role.title}{role.company ? ` at ${role.company}` : ""}</span>}
                      {parsed.totalYearsExperience != null && <span>{parsed.totalYearsExperience} yrs experience</span>}
                      {c.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{c.location}</span>}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Overall fit</p>
                    <p className="text-2xl font-semibold tabular-nums">{fit.score ?? "—"}</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Score label="Resume match" value={c.skillMatch} />
                  <Score label="Skills test" value={a?.score} />
                  <Score label="AI interview" value={ai?.finalScore} suffix="/100" />
                  <div className={`rounded-xl border px-3 py-2 ${L.cls}`}>
                    <p className="text-[11px] opacity-80">Integrity</p>
                    <p className="flex items-center gap-1 text-lg font-semibold tabular-nums">
                      <L.icon className="h-4 w-4" />{report.score ?? "—"}
                    </p>
                  </div>
                </div>

                {c.aiSummary && <p className="mt-4 text-sm leading-relaxed text-slate-700">{c.aiSummary}</p>}

                {(c.matchingSkills.length > 0 || c.missingSkills.length > 0) && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {c.matchingSkills.slice(0, 10).map((s) => (
                      <span key={s} className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-800">{s}</span>
                    ))}
                    {c.missingSkills.slice(0, 5).map((s) => (
                      <span key={s} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500 line-through decoration-slate-400">{s}</span>
                    ))}
                  </div>
                )}

                {topics.length > 0 && (
                  <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                    {topics.map(([topic, pct]) => (
                      <div key={topic} className="flex items-center gap-2 text-xs">
                        <span className="w-28 shrink-0 truncate text-slate-600">{topic}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <span className="block h-full rounded-full bg-indigo-400" style={{ width: `${Math.max(0, Math.min(100, Number(pct) || 0))}%` }} />
                        </span>
                        <span className="w-8 text-right tabular-nums text-slate-600">{Math.round(Number(pct) || 0)}%</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="font-medium text-slate-800">Integrity: {report.label}.</span>{" "}
                  {report.flags.length === 0
                    ? report.level === "pending" ? "Not tested yet." : "No tab switching, copying or webcam concerns."
                    : report.flags.slice(0, 3).map((f) => f.title).join(" · ")}
                </div>
              </li>
            )
          })}
        </ol>

        <footer className="mt-10 flex flex-col items-center gap-2 text-center text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-500"><ClipboardCheck className="h-3 w-3 text-white" /></span>
            Screened with HireVerse · AI-verified shortlists
          </span>
          <span>Scores support a hiring decision; they don&apos;t replace one. Contact details are available from your recruiter.</span>
        </footer>
      </div>
    </main>
  )
}
