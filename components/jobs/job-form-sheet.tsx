"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Briefcase, MapPin, Wallet, FileText, Sparkles, X, Loader2, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

export const DEPARTMENTS = ["Engineering", "Design", "Data", "Product", "Marketing", "Sales", "Operations", "HR", "Finance", "Support"]

const LEVELS = [
  { value: "ENTRY", label: "Entry / Fresher" },
  { value: "MID", label: "Mid-level" },
  { value: "SENIOR", label: "Senior" },
  { value: "LEAD", label: "Lead" },
  { value: "EXECUTIVE", label: "Executive" },
]
const WORK_MODES = [
  { value: "ONSITE", label: "On-site" },
  { value: "HYBRID", label: "Hybrid" },
  { value: "REMOTE", label: "Remote" },
]
const EMPLOYMENT = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "FREELANCE", label: "Freelance" },
]
const CURRENCIES = [
  { value: "INR", symbol: "₹" },
  { value: "USD", symbol: "$" },
  { value: "EUR", symbol: "€" },
  { value: "GBP", symbol: "£" },
  { value: "AED", symbol: "AED" },
]
const MIN_DESCRIPTION = 50

export interface JobFormValues {
  title: string
  department: string
  location: string
  locationType: string
  employmentType: string
  experienceLevel: string
  salaryCurrency: string
  salaryMin: string
  salaryMax: string
  description: string
  requirements: string
  skills: string[]
}

export const EMPTY_JOB: JobFormValues = {
  title: "",
  department: "",
  location: "",
  locationType: "HYBRID",
  employmentType: "FULL_TIME",
  experienceLevel: "MID",
  salaryCurrency: "INR",
  salaryMin: "",
  salaryMax: "",
  description: "",
  requirements: "",
  skills: [],
}

/** Converts a job from the API into form values (for editing). */
export function jobToFormValues(job: any): JobFormValues {
  return {
    title: job?.title ?? "",
    department: job?.department ?? "",
    location: job?.location ?? "",
    locationType: job?.locationType ?? "HYBRID",
    employmentType: job?.employmentType ?? "FULL_TIME",
    experienceLevel: job?.experienceLevel ?? "MID",
    salaryCurrency: job?.salaryCurrency ?? "INR",
    salaryMin: job?.salaryMin != null ? String(job.salaryMin) : "",
    salaryMax: job?.salaryMax != null ? String(job.salaryMax) : "",
    description: job?.description ?? "",
    requirements: (job?.requirements ?? []).join("\n"),
    skills: job?.skills ?? [],
  }
}

/** Converts form values into the API payload. */
export function formValuesToPayload(v: JobFormValues) {
  const num = (s: string) => (s.trim() ? Number(s.replace(/[^\d]/g, "")) : undefined)
  return {
    title: v.title.trim(),
    department: v.department.trim(),
    location: v.location.trim() || (v.locationType === "REMOTE" ? "Remote" : ""),
    locationType: v.locationType as "ONSITE" | "HYBRID" | "REMOTE",
    isRemote: v.locationType === "REMOTE",
    employmentType: v.employmentType as any,
    experienceLevel: v.experienceLevel as any,
    salaryCurrency: v.salaryCurrency,
    salaryMin: num(v.salaryMin),
    salaryMax: num(v.salaryMax),
    description: v.description.trim(),
    requirements: v.requirements.split("\n").map((s) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean),
    skills: v.skills,
  }
}

function formatAmount(raw: string, currency: string) {
  const n = Number(raw.replace(/[^\d]/g, ""))
  if (!n) return ""
  if (currency === "INR") {
    if (n >= 100000) return `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)} LPA`
    return `₹${n.toLocaleString("en-IN")}`
  }
  return n.toLocaleString("en-US")
}

function Section({ icon: Icon, title, hint, children }: { icon: typeof Briefcase; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-soft">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-semibold leading-8">{title}</h3>
          {hint && <p className="-mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function Field({ id, label, required, error, help, children }: { id: string; label: string; required?: boolean; error?: string; help?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-foreground/80">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : help ? <div className="text-xs text-muted-foreground">{help}</div> : null}
    </div>
  )
}

function Segmented({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
            value === o.value
              ? "border-foreground bg-foreground text-background shadow-soft"
              : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function SkillsInput({ value, onChange, id }: { value: string[]; onChange: (v: string[]) => void; id: string }) {
  const [draft, setDraft] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const add = (raw: string) => {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean)
    if (!parts.length) return
    const seen = new Set(value.map((s) => s.toLowerCase()))
    onChange([...value, ...parts.filter((p) => !seen.has(p.toLowerCase()) && (seen.add(p.toLowerCase()), true))].slice(0, 30))
    setDraft("")
  }
  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex min-h-11 w-full cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-input bg-card px-2.5 py-2 transition-shadow focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50"
    >
      {value.map((s) => (
        <span key={s} className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
          {s}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== s)) }}
            className="rounded-full opacity-60 hover:opacity-100"
            aria-label={`Remove ${s}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        id={id}
        value={draft}
        onChange={(e) => {
          if (e.target.value.includes(",")) add(e.target.value)
          else setDraft(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); add(draft) }
          if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1))
        }}
        onBlur={() => add(draft)}
        placeholder={value.length ? "Add another…" : "React, TypeScript, Node.js"}
        className="min-w-[120px] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  )
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "create" | "edit"
  initial?: JobFormValues
  onSubmit: (payload: ReturnType<typeof formValuesToPayload>) => Promise<void>
}

export function JobFormSheet({ open, onOpenChange, mode, initial, onSubmit }: Props) {
  const [v, setV] = useState<JobFormValues>(initial ?? EMPTY_JOB)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)

  // Reset the form each time the sheet opens
  useEffect(() => {
    if (open) {
      setV(initial ?? EMPTY_JOB)
      setTouched(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const set = <K extends keyof JobFormValues>(k: K, val: JobFormValues[K]) => setV((p) => ({ ...p, [k]: val }))

  const errors = useMemo(() => {
    const e: Partial<Record<keyof JobFormValues, string>> = {}
    if (v.title.trim().length < 3) e.title = "Add a job title (at least 3 characters)"
    if (!v.department.trim()) e.department = "Pick a department"
    if (!v.location.trim() && v.locationType !== "REMOTE") e.location = "Add a city, or choose Remote"
    if (v.description.trim().length < MIN_DESCRIPTION) e.description = `At least ${MIN_DESCRIPTION} characters, so the AI can screen well`
    const min = Number(v.salaryMin.replace(/[^\d]/g, ""))
    const max = Number(v.salaryMax.replace(/[^\d]/g, ""))
    if (min && max && min > max) e.salaryMax = "Max should be more than min"
    return e
  }, [v])
  const valid = Object.keys(errors).length === 0
  const show = (k: keyof JobFormValues) => (touched ? errors[k] : undefined)

  const descLen = v.description.trim().length
  const symbol = CURRENCIES.find((c) => c.value === v.salaryCurrency)?.symbol ?? ""
  const deptOptions = DEPARTMENTS.includes(v.department) || !v.department ? DEPARTMENTS : [v.department, ...DEPARTMENTS]

  const submit = async () => {
    setTouched(true)
    if (!valid) {
      document.querySelector<HTMLElement>("[data-job-form] [aria-invalid=true]")?.focus()
      return
    }
    setSaving(true)
    try {
      await onSubmit(formValuesToPayload(v))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl bg-background">
        {/* Header */}
        <SheetHeader className="shrink-0 border-b border-border/70 bg-card px-5 py-5 pr-12 text-left sm:px-6">
          <SheetTitle className="text-lg">{mode === "create" ? "Create a new job" : "Edit job"}</SheetTitle>
          <SheetDescription>
            {mode === "create"
              ? "It's saved as a draft. Publish it when you're ready to take applications."
              : "Changes show on your careers page straight away."}
          </SheetDescription>
        </SheetHeader>

        {/* Scrollable body */}
        <form
          data-job-form
          onSubmit={(e) => { e.preventDefault(); submit() }}
          className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
        >
          <Section icon={Briefcase} title="The role">
            <Field id="job-title" label="Job title" required error={show("title")}>
              <Input
                id="job-title"
                autoFocus={mode === "create"}
                placeholder="Senior Frontend Engineer"
                value={v.title}
                aria-invalid={!!show("title")}
                onChange={(e) => set("title", e.target.value)}
                className="h-11"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="job-dept" label="Department" required error={show("department")}>
                <Select value={v.department} onValueChange={(val) => set("department", val)}>
                  <SelectTrigger id="job-dept" aria-invalid={!!show("department")} className="h-11 w-full">
                    <SelectValue placeholder="Choose department" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {deptOptions.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="job-level" label="Experience level">
                <Select value={v.experienceLevel} onValueChange={(val) => set("experienceLevel", val)}>
                  <SelectTrigger id="job-level" className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {LEVELS.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field id="job-type" label="Employment type">
              <Segmented label="Employment type" value={v.employmentType} onChange={(val) => set("employmentType", val)} options={EMPLOYMENT} />
            </Field>
          </Section>

          <Section icon={MapPin} title="Where they'll work">
            <Field id="job-mode" label="Work mode">
              <Segmented label="Work mode" value={v.locationType} onChange={(val) => set("locationType", val)} options={WORK_MODES} />
            </Field>
            <Field id="job-location" label={v.locationType === "REMOTE" ? "Location (optional)" : "City"} required={v.locationType !== "REMOTE"} error={show("location")}>
              <Input
                id="job-location"
                placeholder={v.locationType === "REMOTE" ? "Remote, India" : "Bengaluru, Karnataka"}
                value={v.location}
                aria-invalid={!!show("location")}
                onChange={(e) => set("location", e.target.value)}
                className="h-11"
              />
            </Field>
          </Section>

          <Section icon={Wallet} title="Pay" hint="Optional. Roles with a salary range get more applicants.">
            <div className="grid grid-cols-[88px_1fr_1fr] gap-2 sm:gap-3">
              <Field id="job-currency" label="Currency">
                <Select value={v.salaryCurrency} onValueChange={(val) => set("salaryCurrency", val)}>
                  <SelectTrigger id="job-currency" className="h-11 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {CURRENCIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.value}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="job-min" label="Min per year" help={formatAmount(v.salaryMin, v.salaryCurrency) || undefined}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{symbol.length === 1 ? symbol : ""}</span>
                  <Input
                    id="job-min"
                    inputMode="numeric"
                    placeholder={v.salaryCurrency === "INR" ? "1200000" : "100000"}
                    value={v.salaryMin}
                    onChange={(e) => set("salaryMin", e.target.value.replace(/[^\d]/g, ""))}
                    className={cn("h-11", symbol.length === 1 && "pl-7")}
                  />
                </div>
              </Field>
              <Field id="job-max" label="Max per year" error={show("salaryMax")} help={formatAmount(v.salaryMax, v.salaryCurrency) || undefined}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{symbol.length === 1 ? symbol : ""}</span>
                  <Input
                    id="job-max"
                    inputMode="numeric"
                    placeholder={v.salaryCurrency === "INR" ? "1800000" : "150000"}
                    value={v.salaryMax}
                    aria-invalid={!!show("salaryMax")}
                    onChange={(e) => set("salaryMax", e.target.value.replace(/[^\d]/g, ""))}
                    className={cn("h-11", symbol.length === 1 && "pl-7")}
                  />
                </div>
              </Field>
            </div>
          </Section>

          <Section icon={FileText} title="Description" hint="The AI uses this to score resumes and write the skills test.">
            <Field
              id="job-desc"
              label="About the role"
              required
              error={show("description")}
              help={
                <div className="flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className={cn("block h-full rounded-full transition-all", descLen >= MIN_DESCRIPTION ? "bg-primary" : "bg-amber-400")}
                      style={{ width: `${Math.min(100, (descLen / MIN_DESCRIPTION) * 100)}%` }}
                    />
                  </span>
                  <span className="tabular-nums">
                    {descLen >= MIN_DESCRIPTION ? <span className="inline-flex items-center gap-1 text-primary"><Check className="h-3 w-3" />Good</span> : `${descLen}/${MIN_DESCRIPTION}`}
                  </span>
                </div>
              }
            >
              <Textarea
                id="job-desc"
                placeholder="What will this person do day to day? What does success look like in the first 6 months?"
                value={v.description}
                aria-invalid={!!show("description")}
                onChange={(e) => set("description", e.target.value)}
                className="min-h-[140px] resize-y leading-relaxed"
              />
            </Field>
            <Field id="job-req" label="Requirements" help="One per line">
              <Textarea
                id="job-req"
                placeholder={"3+ years with React\nShipped a production Next.js app\nComfortable with SQL"}
                value={v.requirements}
                onChange={(e) => set("requirements", e.target.value)}
                className="min-h-[100px] resize-y leading-relaxed"
              />
            </Field>
          </Section>

          <Section icon={Sparkles} title="Skills to screen for" hint="Press Enter or comma to add. Used for resume matching and test questions.">
            <SkillsInput id="job-skills" value={v.skills} onChange={(val) => set("skills", val)} />
          </Section>

          {/* Submit on Enter from a text input */}
          <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
        </form>

        {/* Footer: pinned, always visible */}
        <div className="shrink-0 border-t border-border/70 bg-card/95 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur sm:px-6">
          {touched && !valid && (
            <p className="mb-2 text-xs text-destructive">
              {Object.keys(errors).length === 1 ? "1 field needs attention" : `${Object.keys(errors).length} fields need attention`}
            </p>
          )}
          <div className="flex items-center gap-2">
            <p className="hidden flex-1 text-xs text-muted-foreground sm:block">
              <span className="text-destructive">*</span> Required
            </p>
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving} className="flex-1 sm:flex-none">
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving} className="flex-1 sm:flex-none sm:min-w-36 shadow-soft">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? (mode === "create" ? "Creating…" : "Saving…") : mode === "create" ? "Create job" : "Save changes"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
