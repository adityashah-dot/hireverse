import { ShieldCheck, TriangleAlert, CircleCheck, Mic, ListChecks, FileSearch, Users, EyeOff, MonitorX, Copy } from "lucide-react"
import { cn } from "@/lib/utils"

// Illustrative product UI for the landing page (sample data, not real candidates).

type Integrity = { level: "clean" | "review" | "flagged"; note: string }

const rows: {
  name: string
  initials: string
  match: number
  test: number
  interview: number
  integrity: Integrity
}[] = [
  { name: "Ananya Iyer", initials: "AI", match: 92, test: 88, interview: 84, integrity: { level: "clean", note: "No issues" } },
  { name: "Rohan Mehta", initials: "RM", match: 89, test: 91, interview: 79, integrity: { level: "clean", note: "No issues" } },
  { name: "Priya Nair", initials: "PN", match: 86, test: 82, interview: 81, integrity: { level: "review", note: "3 tab switches" } },
  { name: "Karan Shah", initials: "KS", match: 84, test: 95, interview: 52, integrity: { level: "flagged", note: "2 people on camera" } },
]

const integrityStyles: Record<Integrity["level"], string> = {
  clean: "bg-primary/10 text-primary",
  review: "bg-chart-4/15 text-[oklch(0.55_0.13_60)] dark:text-chart-4",
  flagged: "bg-destructive/10 text-destructive",
}

function Score({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="hidden h-1.5 w-9 overflow-hidden rounded-full bg-muted sm:block">
        <div
          className={cn("h-full rounded-full", value >= 75 ? "bg-primary" : value >= 60 ? "bg-chart-4" : "bg-destructive")}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="tabular-nums text-xs font-medium text-foreground">{value}</span>
    </div>
  )
}

export function ShortlistPreview({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card shadow-2xl shadow-primary/10", className)}>
      {/* Window chrome */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">Senior React Developer</p>
          <p className="text-xs text-muted-foreground">
            <span className="tabular-nums">412</span> applicants → <span className="tabular-nums font-medium text-foreground">12</span> shortlisted
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified shortlist
        </span>
      </div>

      {/* Pipeline counts */}
      <div className="grid grid-cols-4 border-b border-border text-center">
        {[
          { icon: FileSearch, label: "Screened", value: "412" },
          { icon: ListChecks, label: "Tested", value: "64" },
          { icon: Mic, label: "Interviewed", value: "21" },
          { icon: Users, label: "Shortlist", value: "12" },
        ].map((s) => (
          <div key={s.label} className="border-r border-border px-2 py-2.5 last:border-r-0">
            <s.icon className="mx-auto mb-1 h-3.5 w-3.5 text-muted-foreground" />
            <p className="tabular-nums text-sm font-semibold text-foreground">{s.value}</p>
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Ranked table */}
      <div className="px-2 pb-2 pt-1">
        <div className="grid grid-cols-[1.5fr_0.8fr_0.8fr_1.3fr] sm:grid-cols-[1.45fr_repeat(3,0.72fr)_1.55fr] gap-2 px-2 py-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          <span>Candidate</span>
          <span>Match</span>
          <span>Test</span>
          <span className="hidden sm:block">AI interview</span>
          <span>Integrity</span>
        </div>
        {rows.map((r, i) => (
          <div
            key={r.name}
            className={cn(
              "grid grid-cols-[1.5fr_0.8fr_0.8fr_1.3fr] sm:grid-cols-[1.45fr_repeat(3,0.72fr)_1.55fr] items-center gap-2 rounded-lg px-2 py-2",
              i === 0 && "bg-primary/5"
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="tabular-nums w-3 text-xs text-muted-foreground">{i + 1}</span>
              <span className="hidden h-7 w-7 shrink-0 sm:flex items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground">
                {r.initials}
              </span>
              <span className="truncate text-xs font-medium text-foreground">{r.name}</span>
            </div>
            <Score value={r.match} />
            <Score value={r.test} />
            <div className="hidden sm:block">
              <Score value={r.interview} />
            </div>
            <span
              className={cn(
                "inline-flex min-w-0 items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium leading-tight",
                integrityStyles[r.integrity.level]
              )}
            >
              {r.integrity.level === "clean" ? (
                <CircleCheck className="h-3 w-3 shrink-0" />
              ) : (
                <TriangleAlert className="h-3 w-3 shrink-0" />
              )}
              <span className="sm:truncate">{r.integrity.note}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const events = [
  { time: "Test", icon: Copy, text: "Copy attempt blocked", level: "review" as const },
  { time: "Test", icon: MonitorX, text: "Switched to another tab 3 times", level: "review" as const },
  { time: "Interview", icon: Users, text: "Second person detected on camera", level: "flagged" as const },
  { time: "Interview", icon: EyeOff, text: "Looking away from the screen", level: "review" as const },
]

export function IntegrityReportPreview({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5 shadow-xl", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Integrity report</p>
          <p className="mt-0.5 text-base font-semibold text-foreground">Karan Shah · Senior React Developer</p>
        </div>
        <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium", integrityStyles.flagged)}>
          <TriangleAlert className="h-3.5 w-3.5" />
          Needs review
        </span>
      </div>
      <ol className="space-y-2.5">
        {events.map((e) => (
          <li key={e.text} className="flex items-center gap-3 rounded-lg border border-border/60 bg-background/60 px-3 py-2">
            <span className="w-16 shrink-0 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{e.time}</span>
            <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md", integrityStyles[e.level])}>
              <e.icon className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm text-foreground">{e.text}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-muted-foreground">
        You see what happened and when. The decision stays with your team.
      </p>
    </div>
  )
}
