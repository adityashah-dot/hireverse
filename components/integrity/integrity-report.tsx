"use client"

import { ShieldCheck, ShieldAlert, ShieldX, ShieldQuestion, CheckCircle2, Circle, Monitor, Video, Scale } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { IntegrityFlag, IntegrityLevel, IntegrityReport } from "@/lib/integrity"

const LEVEL_STYLE: Record<IntegrityLevel, { icon: typeof ShieldCheck; text: string; bg: string; ring: string; bar: string }> = {
  clean: { icon: ShieldCheck, text: "text-emerald-500", bg: "bg-emerald-500/10", ring: "border-emerald-500/30", bar: "bg-emerald-500" },
  review: { icon: ShieldAlert, text: "text-amber-500", bg: "bg-amber-500/10", ring: "border-amber-500/30", bar: "bg-amber-500" },
  flagged: { icon: ShieldX, text: "text-red-500", bg: "bg-red-500/10", ring: "border-red-500/30", bar: "bg-red-500" },
  pending: { icon: ShieldQuestion, text: "text-muted-foreground", bg: "bg-muted", ring: "border-border", bar: "bg-muted-foreground" },
}

const SEVERITY_DOT: Record<IntegrityFlag["severity"], string> = {
  low: "bg-slate-400",
  medium: "bg-amber-500",
  high: "bg-red-500",
}

const SOURCE_ICON: Record<IntegrityFlag["source"], typeof Monitor> = {
  test: Monitor,
  interview: Video,
  consistency: Scale,
}

const SOURCE_LABEL: Record<IntegrityFlag["source"], string> = {
  test: "Skills test",
  interview: "AI interview",
  consistency: "Cross-check",
}

/** Compact pill for tables and cards. */
export function IntegrityBadge({ report, className }: { report?: IntegrityReport | null; className?: string }) {
  if (!report) return null
  const s = LEVEL_STYLE[report.level]
  const Icon = s.icon
  const badge = (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        s.bg, s.ring, s.text, className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {report.score != null ? report.score : "–"}
      <span className="hidden xl:inline">· {report.label}</span>
    </span>
  )
  return (
    <Tooltip>
      <TooltipTrigger asChild>{badge}</TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="font-medium">Integrity: {report.label}</p>
        <p className="text-xs opacity-80">{report.summary}</p>
        {report.flags.slice(0, 3).map((f) => (
          <p key={f.code} className="text-xs mt-1">• {f.title}</p>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}

function formatTime(iso?: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
}

/** Full integrity report card for the candidate page. */
export function IntegrityReportCard({ report }: { report?: IntegrityReport | null }) {
  if (!report) return null
  const s = LEVEL_STYLE[report.level]
  const Icon = s.icon

  return (
    <Card className={cn("border-2", s.ring)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Icon className={cn("h-5 w-5", s.text)} /> Integrity
          </span>
          {report.score != null && (
            <span className={cn("text-2xl font-bold tabular-nums", s.text)}>
              {report.score}
              <span className="text-sm font-normal text-muted-foreground">/100</span>
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", s.bg, s.text)}>
            {report.label}
          </span>
          <p className="text-sm text-muted-foreground mt-2">{report.summary}</p>
          {report.score != null && (
            <div className="mt-3 h-2 w-full rounded-full bg-muted overflow-hidden">
              <div className={cn("h-full rounded-full transition-all", s.bar)} style={{ width: `${report.score}%` }} />
            </div>
          )}
        </div>

        {report.flags.length > 0 && (
          <ul className="space-y-3">
            {report.flags.map((f) => {
              const SrcIcon = SOURCE_ICON[f.source]
              const when = formatTime(f.firstSeenAt)
              return (
                <li key={f.code} className="flex gap-3">
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", SEVERITY_DOT[f.severity])} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-snug">{f.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{f.detail}</p>
                    <p className="text-[11px] text-muted-foreground/80 mt-0.5 flex items-center gap-1">
                      <SrcIcon className="h-3 w-3" /> {SOURCE_LABEL[f.source]}
                      {when && <> · first seen {when}</>}
                      <span className="ml-auto pl-2 tabular-nums">−{f.penalty}</span>
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        <div className="border-t border-border pt-3 space-y-1.5">
          {report.checks.map((c) => (
            <p key={c.key} className="text-xs flex items-center gap-2 text-muted-foreground">
              {c.done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Circle className="h-3.5 w-3.5" />}
              {c.label}
              {!c.done && <span className="opacity-70">(not done yet)</span>}
            </p>
          ))}
          <p className="text-[11px] text-muted-foreground/70 pt-1">
            Signals for you to review, not proof of cheating. The decision stays with you.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
