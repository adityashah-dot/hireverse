"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { useSession } from "next-auth/react"
import {
  Users, ClipboardCheck, ShieldAlert, Star, ArrowRight, ArrowUpRight, Clock, User, FileCheck, Plus,
  RefreshCw, Briefcase, ScanSearch, ShieldCheck, ShieldX, ShieldQuestion, Upload,
} from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { GetStartedCard } from "@/components/onboarding/get-started-card"
import { cn } from "@/lib/utils"

const activityIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  candidate_created: User,
  candidate_applied: User,
  candidate_bulk_added: Upload,
  candidate_stage_changed: ArrowUpRight,
  assessment_sent: FileCheck,
  assessment_completed: FileCheck,
  resume_processed: FileCheck,
  job_created: Plus,
  interview_scheduled: Clock,
}

const STAGES: { key: string; label: string; color: string }[] = [
  { key: "APPLIED", label: "Applied", color: "bg-slate-300 dark:bg-slate-600" },
  { key: "SCREENING", label: "Screening", color: "bg-sky-300 dark:bg-sky-700" },
  { key: "SHORTLISTED", label: "Shortlisted", color: "bg-emerald-300 dark:bg-emerald-700" },
  { key: "ASSESSMENT_SENT", label: "Test sent", color: "bg-indigo-300 dark:bg-indigo-700" },
  { key: "ASSESSMENT_DONE", label: "Test done", color: "bg-violet-300 dark:bg-violet-700" },
  { key: "INTERVIEW", label: "Interview", color: "bg-pink-300 dark:bg-pink-700" },
  { key: "OFFER", label: "Offer", color: "bg-amber-300 dark:bg-amber-700" },
  { key: "HIRED", label: "Hired", color: "bg-emerald-500" },
]

const INTEGRITY_STYLE: Record<string, { icon: typeof ShieldCheck; cls: string }> = {
  clean: { icon: ShieldCheck, cls: "bg-tile-emerald text-tile-emerald-fg" },
  review: { icon: ShieldAlert, cls: "bg-tile-amber text-tile-amber-fg" },
  flagged: { icon: ShieldX, cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  pending: { icon: ShieldQuestion, cls: "bg-muted text-muted-foreground" },
}

const AVATAR_TONES = [
  "bg-tile-emerald text-tile-emerald-fg",
  "bg-tile-indigo text-tile-indigo-fg",
  "bg-tile-amber text-tile-amber-fg",
  "bg-tile-pink text-tile-pink-fg",
]

const fadeUp = (i: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] as const },
})

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase()
}

function timeAgo(date: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(date).getTime()) / 1000))
  if (s < 60) return "just now"
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

interface Props {
  initialData?: any
}

export default function DashboardClient({ initialData }: Props) {
  const { data: session } = useSession()
  const [analytics, setAnalytics] = useState<any>(initialData ?? null)
  const [range, setRange] = useState<7 | 30 | 90>(30)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoading, setIsLoading] = useState(!initialData)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [hello, setHello] = useState("Welcome back")

  // Time-of-day greeting only on the client, so server and client HTML match
  useEffect(() => { setHello(greeting()) }, [])

  const load = async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true)
    else if (!analytics) setIsLoading(true)
    setLoadError(null)
    try {
      const res = await fetch(`/api/analytics/dashboard?rangeDays=${range}`)
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setAnalytics((await res.json()).data)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load your overview")
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    if (analytics && range === 30 && analytics.overview?.rangeDays === 30) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range])

  useEffect(() => {
    const onVisible = () => { if (!document.hidden) load() }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 rounded-full" />
          <Skeleton className="h-4 w-80 rounded-full" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    )
  }

  const o = analytics?.overview ?? {}
  const pipeline: Record<string, number> = analytics?.pipeline ?? {}
  const shortlist = analytics?.shortlist ?? { needsReview: 0, tested: 0, top: [] }
  // Proctoring events (tab switches, copy attempts) are noise here; they live in the integrity report
  const activities: any[] = (analytics?.recentActivities ?? []).filter((a: any) => !String(a.action).startsWith("assessment_event_"))
  const topJobs: any[] = analytics?.topJobs ?? []
  const firstName = (session?.user?.name || "").split(" ")[0]
  const maxStage = Math.max(1, ...STAGES.map((s) => pipeline[s.key] ?? 0))

  const tiles = [
    { label: "Applicants", value: o.totalCandidates ?? 0, sub: `+${o.candidatesInRange ?? 0} in ${range} days`, icon: Users, tone: "emerald", href: "/candidates" },
    { label: "Tested", value: o.assessmentsCompleted ?? 0, sub: `${o.assessmentCompletionRate ?? 0}% of tests finished`, icon: ClipboardCheck, tone: "indigo", href: "/assessments" },
    { label: "Needs review", value: shortlist.needsReview, sub: "integrity signals", icon: ShieldAlert, tone: "amber", href: "/candidates" },
    { label: "Shortlisted", value: (pipeline.SHORTLISTED ?? 0) + (pipeline.OFFER ?? 0), sub: `${pipeline.HIRED ?? 0} hired so far`, icon: Star, tone: "pink", href: "/pipeline" },
  ] as const

  return (
    <div className="space-y-6">
      {loadError && (
        <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <span>{loadError}</span>
          <button onClick={() => load(true)} className="font-medium underline-offset-2 hover:underline">Retry</button>
        </div>
      )}

      {/* Greeting */}
      <motion.div {...fadeUp(0)} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {hello}{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {o.newCandidatesThisWeek ?? 0} new applicant{o.newCandidatesThisWeek === 1 ? "" : "s"} this week
            {shortlist.needsReview ? ` · ${shortlist.needsReview} need${shortlist.needsReview === 1 ? "s" : ""} your review` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-border/70 bg-card p-1 shadow-soft" role="tablist" aria-label="Date range">
            {([7, 30, 90] as const).map((r) => (
              <button
                key={r}
                role="tab"
                aria-selected={range === r}
                onClick={() => setRange(r)}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  range === r ? "text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {range === r && (
                  <motion.span layoutId="range-pill" className="absolute inset-0 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">{r}d</span>
              </button>
            ))}
          </div>
          <button
            onClick={() => load(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border/70 bg-card shadow-soft transition-shadow hover:shadow-lift"
            aria-label="Refresh"
          >
            <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
          </button>
        </div>
      </motion.div>

      <GetStartedCard state={analytics?.onboarding} />

      {/* Pastel stat tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {tiles.map((t, i) => (
          <motion.div key={t.label} {...fadeUp(i + 1)}>
            <Link
              href={t.href}
              className={cn(
                "group block rounded-2xl p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift",
                t.tone === "emerald" && "bg-tile-emerald text-tile-emerald-fg",
                t.tone === "indigo" && "bg-tile-indigo text-tile-indigo-fg",
                t.tone === "amber" && "bg-tile-amber text-tile-amber-fg",
                t.tone === "pink" && "bg-tile-pink text-tile-pink-fg",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium sm:text-sm">{t.label}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 dark:bg-white/10 transition-transform group-hover:scale-110">
                  <t.icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{t.value.toLocaleString()}</p>
              <p className="mt-1 text-[11px] opacity-80 sm:text-xs">{t.sub}</p>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Bento: shortlist + CTA/activity */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.section {...fadeUp(5)} className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Top of the shortlist</h2>
              <p className="text-xs text-muted-foreground">Ranked by resume, test and interview · {shortlist.tested} tested</p>
            </div>
            <Link href="/candidates" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent hover:text-accent-foreground">
              All candidates <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {shortlist.top.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl bg-muted/50 px-6 py-10 text-center">
              <ScanSearch className="h-8 w-8 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">Your shortlist builds itself here</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">Once candidates finish a skills test they're ranked here, with an integrity check on each one.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {shortlist.top.map((c: any, i: number) => {
                const s = INTEGRITY_STYLE[c.integrity.level] ?? INTEGRITY_STYLE.pending
                return (
                  <li key={c.id}>
                    <Link href={`/candidates/${c.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted/60">
                      <span className="w-4 text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold", AVATAR_TONES[i % AVATAR_TONES.length])}>
                        {initials(c.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-sm font-medium">
                          <span className="truncate">{c.name}</span>
                          {c.recommended && <Star className="h-3.5 w-3.5 shrink-0 fill-emerald-500 text-emerald-500" aria-label="Recommended" />}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {c.jobTitle} · Fit {c.fitScore ?? "–"} · {c.evidence}/3 steps
                        </span>
                      </span>
                      <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium", s.cls)} title={`Integrity: ${c.integrity.label}`}>
                        <s.icon className="h-3.5 w-3.5" />
                        {c.integrity.score ?? "–"}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </motion.section>

        <div className="flex flex-col gap-4">
          <motion.section {...fadeUp(6)} className="relative overflow-hidden rounded-2xl bg-foreground p-5 text-background shadow-lift">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/25 blur-2xl" aria-hidden="true" />
            <ScanSearch className="relative h-6 w-6 text-primary" />
            <h2 className="relative mt-3 text-lg font-semibold leading-snug">Screen a new job</h2>
            <p className="relative mt-1 text-sm opacity-70">Drop in hundreds of resumes and get a ranked, verified shortlist.</p>
            <Link
              href="/jobs"
              className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-transform hover:translate-x-0.5"
            >
              <Upload className="h-4 w-4" /> Choose a job
            </Link>
          </motion.section>

          <motion.section {...fadeUp(7)} className="flex-1 rounded-2xl border border-border/70 bg-card p-5 shadow-soft">
            <h2 className="font-semibold">Recent activity</h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing yet in the last {range} days.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {activities.slice(0, 5).map((a) => {
                  const Icon = activityIcons[a.action] || Clock
                  const what = (a.action || "").replace(/^candidate_|^assessment_event_/, "").replace(/_/g, " ")
                  return (
                    <li key={a.id} className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">
                          {a.candidate?.name ? <span className="font-medium">{a.candidate.name}</span> : null}
                          {a.candidate?.name ? " · " : ""}
                          <span className="text-muted-foreground">{what}</span>
                        </span>
                        <span className="text-xs text-muted-foreground">{timeAgo(a.createdAt)}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </motion.section>
        </div>
      </div>

      {/* Pipeline + top jobs */}
      <div className="grid gap-4 lg:grid-cols-3">
        <motion.section {...fadeUp(8)} className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Hiring pipeline</h2>
            <Link href="/pipeline" className="text-xs font-medium text-muted-foreground hover:text-foreground">Open board →</Link>
          </div>
          <div className="space-y-2.5">
            {STAGES.map((s, i) => {
              const n = pipeline[s.key] ?? 0
              return (
                <div key={s.key} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-xs text-muted-foreground sm:w-24">{s.label}</span>
                  <div className="relative h-7 flex-1 overflow-hidden rounded-full bg-muted/60">
                    <motion.div
                      className={cn("absolute inset-y-0 left-0 rounded-full", s.color)}
                      initial={{ width: 0 }}
                      animate={{ width: n ? `max(28px, ${(n / maxStage) * 100}%)` : 0 }}
                      transition={{ duration: 0.7, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <span className="w-8 text-right text-sm font-semibold tabular-nums">{n}</span>
                </div>
              )
            })}
          </div>
        </motion.section>

        <motion.section {...fadeUp(9)} className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Active jobs</h2>
            <Link href="/jobs" className="text-xs font-medium text-muted-foreground hover:text-foreground">View all →</Link>
          </div>
          {topJobs.length === 0 ? (
            <Link href="/jobs?new=1" className="flex items-center gap-3 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground">
              <Plus className="h-4 w-4" /> Post your first job
            </Link>
          ) : (
            <ul className="space-y-1">
              {topJobs.map((job, i) => (
                <li key={job.id}>
                  <Link href={`/jobs/${job.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", AVATAR_TONES[(i + 1) % AVATAR_TONES.length])}>
                      <Briefcase className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{job.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{job.department}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-semibold tabular-nums">{job._count?.candidates ?? job.totalApplications ?? 0}</span>
                      <span className="block text-[10px] text-muted-foreground">applicants</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </motion.section>
      </div>
    </div>
  )
}
