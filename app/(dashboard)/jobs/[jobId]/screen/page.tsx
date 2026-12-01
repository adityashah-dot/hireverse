"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  ArrowLeft, UploadCloud, FileText, Loader2, CheckCircle2, XCircle, Copy as CopyIcon, Send, Star, RefreshCw,
  ClipboardCheck, Mic, ScanSearch,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { IntegrityBadge } from "@/components/integrity/integrity-report"
import { ShareShortlistDialog } from "@/components/screening/share-shortlist-dialog"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { ShortlistRow, ScreeningStep } from "@/lib/shortlist"
import type { IntegrityReport } from "@/lib/integrity"

type Candidate = {
  id: string
  name: string
  email: string
  skillMatch: number | null
  testScore: number | null
  testStatus: string | null
  interviewScore: number | null
  testUrl: string | null
  integrity: IntegrityReport
}
type SentLink = {
  candidateId: string
  name: string
  email: string
  assessmentUrl: string
  emailed: boolean
  emailError?: string
  whatsapped: boolean | null
  whatsappLink: string | null
}
type Row = ShortlistRow<Candidate>

type UploadItem = {
  key: string
  file: File
  state: "queued" | "working" | "created" | "duplicate" | "error"
  message?: string
}

const STEP_LABEL: Record<ScreeningStep, string> = {
  parsing: "Reading resume",
  screened: "Resume screened",
  test_sent: "Test sent",
  test_done: "Test done",
  interview_done: "Interview done",
}

const ACCEPT = ".pdf,.doc,.docx,.txt"
const PARALLEL_UPLOADS = 2

function scoreCell(v: number | null | undefined, suffix = "%") {
  if (v == null) return <span className="text-muted-foreground">—</span>
  const tone = v >= 70 ? "text-emerald-500" : v >= 40 ? "text-amber-500" : "text-red-500"
  return <span className={cn("font-medium tabular-nums", tone)}>{Math.round(v)}{suffix}</span>
}

export default function ScreenJobPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const { toast } = useToast()
  const [job, setJob] = useState<{ id: string; title: string } | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [uploads, setUploads] = useState<UploadItem[]>([])
  const [dragging, setDragging] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [minMatch, setMinMatch] = useState(60)
  const [sending, setSending] = useState(false)
  const [sentLinks, setSentLinks] = useState<SentLink[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const runningRef = useRef(0)

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/screen`, { cache: "no-store" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Failed to load")
      setJob(json.data.job)
      setRows(json.data.rows)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [jobId])

  useEffect(() => { load() }, [load])

  // ── Upload queue: PARALLEL_UPLOADS files at a time, refresh the shortlist as each finishes ──
  // The queue lives in a ref (side effects must not run inside state updaters).
  const pendingRef = useRef<UploadItem[]>([])
  const patch = (key: string, changes: Partial<UploadItem>) =>
    setUploads((p) => p.map((u) => (u.key === key ? { ...u, ...changes } : u)))

  const pump = useCallback(() => {
    while (runningRef.current < PARALLEL_UPLOADS && pendingRef.current.length) {
      const item = pendingRef.current.shift()!
      runningRef.current += 1
      patch(item.key, { state: "working" })
      const body = new FormData()
      body.append("file", item.file)
      fetch(`/api/jobs/${jobId}/screen/upload`, { method: "POST", body })
        .then(async (res) => {
          const json = await res.json().catch(() => ({}))
          const state: UploadItem["state"] =
            json.status === "created" ? "created" : json.status === "duplicate" ? "duplicate" : "error"
          const message =
            state === "created" ? `${json.name} · ${json.skillMatch ?? 0}% match`
            : state === "duplicate" ? `${json.name} is already in this job`
            : json.error || "Failed"
          patch(item.key, { state, message })
          if (state === "created") load()
          window.dispatchEvent(new Event("credits:changed"))
          if (json.code === "no_credits") {
            // Out of credits: put the rest back as not processed, so nothing is charged or lost
            const rest = pendingRef.current.splice(0)
            rest.forEach((r) => patch(r.key, { state: "error", message: "Not processed: out of credits" }))
            toast({
              title: "Out of credits",
              description: "Buy a credit pack on the Billing page, then upload the remaining resumes again.",
              variant: "destructive",
            })
          }
        })
        .catch(() => patch(item.key, { state: "error", message: "Network error" }))
        .finally(() => {
          runningRef.current -= 1
          pump()
        })
    }
  }, [jobId, load])

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => /\.(pdf|docx?|txt)$/i.test(f.name))
    if (!list.length) {
      toast({ title: "No resumes found", description: "Upload PDF, DOC, DOCX or TXT files.", variant: "destructive" })
      return
    }
    const items = list.map((file, i) => ({ key: `${Date.now()}-${i}-${file.name}`, file, state: "queued" as const }))
    setUploads((prev) => [...prev, ...items])
    pendingRef.current.push(...items)
    pump()
  }

  const counts = useMemo(() => {
    const c = { total: uploads.length, done: 0, created: 0, duplicate: 0, error: 0 }
    for (const u of uploads) {
      if (u.state === "created") c.created++
      if (u.state === "duplicate") c.duplicate++
      if (u.state === "error") c.error++
      if (!["queued", "working"].includes(u.state)) c.done++
    }
    return c
  }, [uploads])

  // ── Selection + bulk send ──
  const untested = rows.filter((r) => r.step === "screened")
  const toggle = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const selectByMatch = () =>
    setSelected(new Set(untested.filter((r) => (r.candidate.skillMatch ?? 0) >= minMatch).map((r) => r.candidate.id)))

  const sendTests = async () => {
    const ids = [...selected]
    if (!ids.length) return
    setSending(true)
    toast({ title: `Sending tests to ${ids.length} candidate${ids.length === 1 ? "" : "s"}…`, description: "The first send for a job writes its questions with AI; this can take up to a minute." })
    try {
      const res = await fetch(`/api/jobs/${jobId}/screen/send-tests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateIds: ids }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Failed to send tests")
      const results = json.data.results as ({ status: string; reason?: string } & Partial<SentLink>)[]
      const sentRows = results.filter((r) => r.status === "sent") as unknown as SentLink[]
      const sent = sentRows.length
      const notEmailed = sentRows.filter((r) => !r.emailed).length
      setSentLinks(sentRows)
      const skipped = results.filter((r) => r.status === "skipped").length
      const failed = results.filter((r) => r.status === "error").length
      toast({
        title: `Skills test sent to ${sent} candidate${sent === 1 ? "" : "s"}`,
        description: [notEmailed && `${notEmailed} not emailed: copy the links below`, skipped && `${skipped} skipped (already sent)`, failed && `${failed} failed`].filter(Boolean).join(" · ") || `Same ${json.data.questionCount}-question test for everyone, in shuffled order.`,
        variant: failed && !sent ? "destructive" : undefined,
      })
      setSelected(new Set())
      load()
    } catch (e) {
      toast({ title: "Could not send tests", description: (e as Error).message, variant: "destructive" })
    } finally {
      setSending(false)
    }
  }

  const copyText = async (text: string, title: string) => {
    await navigator.clipboard.writeText(text)
    toast({ title })
  }

  const recommended = rows.filter((r) => r.recommended).length
  const flagged = rows.filter((r) => r.candidate.integrity.level === "flagged").length

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }
  if (error || !job) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-muted-foreground">{error || "Job not found"}</p>
        <Button variant="outline" asChild><Link href="/jobs">Back to jobs</Link></Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href={`/jobs/${job.id}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-2">
            <ArrowLeft className="h-4 w-4" /> {job.title}
          </Link>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <ScanSearch className="h-6 w-6 text-primary" /> Screen applicants
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Drop in resumes → AI scores each one → send the best a proctored test → get a ranked, verified shortlist.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
          <ShareShortlistDialog
            jobId={job.id}
            jobTitle={job.title}
            rows={rows.map((r) => ({
              rank: r.rank,
              fitScore: r.fitScore,
              recommended: r.recommended,
              tested: r.step === "test_done" || r.step === "interview_done",
              candidate: { id: r.candidate.id, name: r.candidate.name, integrity: r.candidate.integrity },
            }))}
          />
        </div>
      </div>

      {/* Step 1: upload */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">1. Add resumes</CardTitle>
          <CardDescription>PDF, DOC, DOCX or TXT, up to 10 MB each. Name, email and skills are read from the resume. Duplicates are skipped.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
            className={cn(
              "w-full rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
              dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/40",
            )}
          >
            <UploadCloud className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-medium">Drop resumes here or click to choose</p>
            <p className="text-xs text-muted-foreground mt-1">You can select many files at once</p>
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = "" }}
          />

          {uploads.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {counts.done}/{counts.total} processed · {counts.created} added
                  {counts.duplicate ? ` · ${counts.duplicate} duplicate` : ""}
                  {counts.error ? ` · ${counts.error} failed` : ""}
                </span>
                {counts.done === counts.total && (
                  <Button variant="ghost" size="sm" onClick={() => setUploads([])}>Clear</Button>
                )}
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-primary transition-all" style={{ width: `${(counts.done / counts.total) * 100}%` }} />
              </div>
              <ul className="max-h-56 overflow-y-auto divide-y divide-border rounded-lg border border-border">
                {uploads.map((u) => (
                  <li key={u.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                    {u.state === "working" || u.state === "queued" ? (
                      <Loader2 className={cn("h-4 w-4 shrink-0", u.state === "working" ? "animate-spin text-primary" : "text-muted-foreground")} />
                    ) : u.state === "created" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : u.state === "duplicate" ? (
                      <FileText className="h-4 w-4 shrink-0 text-amber-500" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                    )}
                    <span className="truncate flex-1">{u.file.name}</span>
                    <span className={cn("text-xs shrink-0", u.state === "error" ? "text-red-500" : "text-muted-foreground")}>
                      {u.state === "queued" ? "Waiting" : u.state === "working" ? "Reading & scoring…" : u.message}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {sentLinks.length > 0 && (
        <Card className="border-primary/30">
          <CardHeader className="pb-3 flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="text-base">Test links sent</CardTitle>
              <CardDescription>Each link works once. Paste into WhatsApp or email if a candidate didn&apos;t get it.</CardDescription>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyText(sentLinks.map((l) => `${l.name}: ${l.assessmentUrl}`).join("\n"), "All test links copied")}
              >
                <CopyIcon className="mr-2 h-4 w-4" />Copy all
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSentLinks([])}>Close</Button>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border text-sm">
              {sentLinks.map((l) => (
                <li key={l.candidateId} className="flex items-center gap-3 py-2">
                  {l.emailed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Emailed" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-amber-500" aria-label="Not emailed" />
                  )}
                  <span className="font-medium shrink-0">{l.name}</span>
                  <span className="text-xs text-muted-foreground truncate flex-1">
                    {[
                      l.emailed ? "Emailed" : "Email failed",
                      l.whatsapped === true ? "WhatsApp sent" : l.whatsapped === false ? "WhatsApp failed" : null,
                    ].filter(Boolean).join(" · ")}
                  </span>
                  {l.whatsappLink && l.whatsapped !== true && (
                    <a
                      href={l.whatsappLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center rounded-full bg-[#25D366]/15 px-2.5 text-xs font-medium text-[#128C7E] hover:bg-[#25D366]/25 dark:text-[#25D366]"
                      title="Open WhatsApp with the invite typed in"
                    >
                      WhatsApp
                    </a>
                  )}
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyText(l.assessmentUrl, `Link for ${l.name} copied`)}>
                    <CopyIcon className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Step 2/3: shortlist */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <CardTitle className="text-lg">2. Test the best matches · 3. Ranked shortlist</CardTitle>
              <CardDescription>
                {rows.length} candidate{rows.length === 1 ? "" : "s"} · {untested.length} not tested yet · {recommended} recommended
                {flagged ? ` · ${flagged} flagged` : ""}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="minMatch" className="text-xs text-muted-foreground whitespace-nowrap">Resume match ≥</Label>
                <Input
                  id="minMatch"
                  type="number"
                  min={0}
                  max={100}
                  value={minMatch}
                  onChange={(e) => setMinMatch(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                  className="h-8 w-16"
                />
                <Button variant="outline" size="sm" onClick={selectByMatch} disabled={!untested.length}>
                  Select untested
                </Button>
              </div>
              <Button size="sm" onClick={sendTests} disabled={!selected.size || sending}>
                {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Send skills test ({selected.size})
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0 sm:px-6">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">
              No candidates yet. Add resumes above, or share the job&apos;s careers link.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground border-b border-border">
                    <th className="py-2 pl-4 sm:pl-2 w-8"></th>
                    <th className="py-2 w-10">#</th>
                    <th className="py-2">Candidate</th>
                    <th className="py-2 text-right">Resume</th>
                    <th className="py-2 text-right hidden md:table-cell"><ClipboardCheck className="inline h-3.5 w-3.5 mr-1" />Test</th>
                    <th className="py-2 text-right hidden md:table-cell"><Mic className="inline h-3.5 w-3.5 mr-1" />Interview</th>
                    <th className="py-2 text-right">Fit</th>
                    <th className="py-2 pl-4">Integrity</th>
                    <th className="py-2 pr-4 hidden lg:table-cell">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const c = r.candidate
                    const canSelect = r.step === "screened"
                    return (
                      <tr
                        key={c.id}
                        className={cn(
                          "border-b border-border/60 hover:bg-muted/40",
                          c.integrity.level === "flagged" && "opacity-70",
                        )}
                      >
                        <td className="py-2.5 pl-4 sm:pl-2">
                          <Checkbox
                            checked={selected.has(c.id)}
                            disabled={!canSelect}
                            onCheckedChange={() => toggle(c.id)}
                            aria-label={`Select ${c.name}`}
                          />
                        </td>
                        <td className="py-2.5 tabular-nums text-muted-foreground">{r.rank}</td>
                        <td className="py-2.5 min-w-[180px]">
                          <Link href={`/candidates/${c.id}`} className="font-medium hover:underline inline-flex items-center gap-1.5">
                            {c.name}
                            {r.recommended && <Star className="h-3.5 w-3.5 fill-emerald-500 text-emerald-500" aria-label="Recommended" />}
                          </Link>
                          <p className="text-xs text-muted-foreground truncate max-w-[220px]">{c.email}</p>
                        </td>
                        <td className="py-2.5 text-right">{scoreCell(c.skillMatch)}</td>
                        <td className="py-2.5 text-right hidden md:table-cell">{scoreCell(c.testScore)}</td>
                        <td className="py-2.5 text-right hidden md:table-cell">{scoreCell(c.interviewScore, "")}</td>
                        <td className="py-2.5 text-right">
                          <span className="font-semibold tabular-nums">{r.fitScore ?? "—"}</span>
                          <span className="block text-[10px] text-muted-foreground">{r.evidence}/3 steps</span>
                        </td>
                        <td className="py-2.5 pl-4"><IntegrityBadge report={c.integrity} /></td>
                        <td className="py-2.5 pr-4 hidden lg:table-cell text-xs text-muted-foreground whitespace-nowrap">
                          {STEP_LABEL[r.step]}
                          {c.testUrl && (
                            <button
                              type="button"
                              onClick={() => copyText(c.testUrl!, `Test link for ${c.name} copied`)}
                              className="ml-2 inline-flex items-center text-primary hover:underline"
                              title="Copy test link"
                            >
                              <CopyIcon className="h-3 w-3 mr-0.5" />link
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[11px] text-muted-foreground px-4 sm:px-0 pt-3">
            Fit = resume 30% · test 35% · AI interview 35%, using the steps done so far.{" "}
            <Star className="inline h-3 w-3 fill-emerald-500 text-emerald-500" /> Recommended = fit ≥ 70 after a test, not flagged.
            Flagged candidates are listed last. Send AI interviews from each candidate&apos;s page.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
