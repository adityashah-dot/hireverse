import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleCheck,
  ClipboardCheck,
  FileSearch,
  Fingerprint,
  Globe,
  CalendarClock,
  Kanban,
  ListChecks,
  Mic,
  ScanFace,
  ShieldCheck,
  Upload,
  X,
  Minus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { DemoVideoButton } from "@/components/landing/demo-video-dialog"
import { IntegrityReportPreview, ShortlistPreview } from "@/components/landing/product-previews"

export const metadata: Metadata = {
  title: { absolute: "HireVerse: AI-verified shortlists for recruiters" },
  description:
    "HireVerse screens every applicant with AI resume matching, a proctored skills test and an AI voice interview, then gives you a ranked shortlist with an integrity report on each candidate.",
}

const steps = [
  {
    icon: Upload,
    title: "Collect applicants",
    body: "Share your own careers page link or import candidates from a CSV. Every resume lands in one pipeline.",
  },
  {
    icon: FileSearch,
    title: "AI reads every resume",
    body: "Resumes are parsed into skills, experience and education, and scored against the job's requirements.",
  },
  {
    icon: ListChecks,
    title: "Proctored skills test",
    body: "Top matches get a one-time test link with questions generated for the role. Tab switches and copying are recorded.",
  },
  {
    icon: Mic,
    title: "AI voice interview",
    body: "Candidates answer spoken questions in the browser. Answers are transcribed and scored, and difficulty adapts as they go.",
  },
]

const features = [
  {
    icon: FileSearch,
    title: "Resume parsing & skill match",
    body: "See matching and missing skills for every applicant instead of reading 400 PDFs.",
  },
  {
    icon: ListChecks,
    title: "Role-specific tests",
    body: "Multiple-choice questions generated for each job and experience level, with expiring one-time links.",
  },
  {
    icon: Mic,
    title: "AI voice interviews",
    body: "A first-round interview that runs any time of day, with the full transcript and per-answer scores.",
  },
  {
    icon: Kanban,
    title: "Visual pipeline",
    body: "Move candidates from Applied to Hired on a board, with notes and a full activity history.",
  },
  {
    icon: Globe,
    title: "Your own careers page",
    body: "A branded page listing only your open roles. Candidates apply in minutes, no login needed.",
  },
  {
    icon: CalendarClock,
    title: "Scheduling & emails",
    body: "Interview invites with calendar files, email templates, and alerts when candidates apply or finish.",
  },
]

const comparison: { row: string; ats: boolean | "partial"; tests: boolean | "partial"; hv: boolean }[] = [
  { row: "Jobs, pipeline & careers page", ats: true, tests: false, hv: true },
  { row: "AI resume matching", ats: "partial", tests: false, hv: true },
  { row: "Proctored skills tests", ats: false, tests: true, hv: true },
  { row: "AI voice interviews", ats: false, tests: "partial", hv: true },
  { row: "One integrity report per candidate", ats: false, tests: false, hv: true },
]

const faqs = [
  {
    q: "Do candidates need to install anything?",
    a: "No. The test and the AI interview run in the browser. The AI interview needs a microphone and a webcam, and candidates are told that before they start.",
  },
  {
    q: "Does the AI decide who gets hired?",
    a: "No. HireVerse ranks candidates and shows you what it observed, including scores, transcripts and integrity events. Your team reviews and makes every decision.",
  },
  {
    q: "How is the AI interview scored?",
    a: "Each spoken answer is transcribed and scored against the question. Questions get harder or easier based on how the candidate is doing. You can read every transcript and score.",
  },
  {
    q: "What happens to candidate data?",
    a: "Each company's candidates are kept separate. You can export or permanently erase a candidate's data on request.",
  },
  {
    q: "How much does it cost?",
    a: "HireVerse is free during early access. After that, the ATS stays free and you pay per candidate screened, so you only pay when it saves you time.",
  },
]

function Mark({ value }: { value: boolean | "partial" }) {
  if (value === "partial")
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="h-4 w-4" aria-hidden />
        <span>Some</span>
      </span>
    )
  return value ? (
    <Check className="mx-auto h-5 w-5 text-primary" aria-label="Yes" />
  ) : (
    <X className="mx-auto h-5 w-5 text-muted-foreground/50" aria-label="No" />
  )
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="HireVerse home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <ClipboardCheck className="h-5 w-5" />
      </span>
      <span className="text-lg font-bold tracking-tight text-foreground">HireVerse</span>
    </Link>
  )
}

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#integrity" className="transition-colors hover:text-foreground">Integrity</a>
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#faq" className="transition-colors hover:text-foreground">FAQ</a>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">
                Start free
                <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="relative">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_10%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_70%)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] opacity-40 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
          />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:pb-28 lg:pt-20">
            <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
              <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary sm:text-sm">
                <ShieldCheck className="h-4 w-4" />
                For recruitment agencies & high-volume hiring teams
              </p>
              <h1 className="text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                From 500 applicants to a shortlist{" "}
                <span className="text-primary">you can trust.</span>
              </h1>
              <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
                HireVerse reads every resume, runs a proctored skills test and an AI voice interview, then ranks your
                candidates with an integrity report on each one. You only meet people worth meeting.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" className="h-12 px-6 text-base shadow-lg shadow-primary/25" asChild>
                  <Link href="/register">
                    Start free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <DemoVideoButton className="h-12 bg-background/60 px-6 text-base" />
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {["Free during early access", "No credit card", "Candidates only need a browser"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <CircleCheck className="h-4 w-4 text-primary" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-8 motion-safe:duration-1000">
              <ShortlistPreview />
              <p className="mt-3 text-center text-xs text-muted-foreground">Sample shortlist with illustrative data</p>
            </div>
          </div>
        </section>

        {/* The problem, with sources */}
        <section aria-labelledby="problem-heading" className="border-y border-border bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 id="problem-heading" className="text-center text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Hiring in 2026 has a trust problem
            </h2>
            <div className="mt-8 grid gap-8 sm:grid-cols-3">
              {[
                { stat: "67%", text: "of HR leaders say AI-written applications are slowing hiring down", source: "Robert Half" },
                { stat: "86%", text: "of hiring teams caught or suspected candidate fraud in the past year", source: "Greenhouse" },
                { stat: "1 in 5", text: "recruiters confirmed a deepfake or identity swap in a video interview", source: "Pin" },
              ].map((s) => (
                <div key={s.stat} className="text-center sm:text-left">
                  <p className="tabular-nums text-4xl font-bold tracking-tight text-foreground">{s.stat}</p>
                  <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground/70">Source: {s.source} survey</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">How it works</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                Four checks run for you. Only the best candidates reach your calendar.
              </h2>
            </div>
            <ol className="relative mt-14 grid gap-6 md:grid-cols-4">
              <div aria-hidden className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-primary/0 via-primary/40 to-primary/0 md:block" />
              {steps.map((s, i) => (
                <li key={s.title} className="relative">
                  <div className="relative z-10 mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/30 bg-background text-primary shadow-sm">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <p className="tabular-nums text-xs font-semibold text-muted-foreground">Step {i + 1}</p>
                  <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-12 flex flex-col items-start gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <p className="text-pretty font-medium">
                  The result: a ranked shortlist with scores, transcripts and an integrity report for every candidate.
                </p>
              </div>
              <DemoVideoButton label="See it in action" className="h-10 shrink-0 bg-background px-4 text-sm" />
            </div>
          </div>
        </section>

        {/* Integrity */}
        <section id="integrity" className="scroll-mt-20 border-y border-border bg-muted/40">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Integrity report</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                A score is only useful if you know it was earned.
              </h2>
              <p className="mt-4 text-pretty text-lg leading-relaxed text-muted-foreground">
                Every test and AI interview records what happened, so you can tell a strong candidate from a well-coached
                one.
              </p>
              <ul className="mt-8 space-y-5">
                {[
                  {
                    icon: ListChecks,
                    title: "During the skills test",
                    body: "Tab switches are counted, copying and right-click are blocked, and each link works once before it expires.",
                  },
                  {
                    icon: ScanFace,
                    title: "During the AI interview",
                    body: "The webcam flags when no face is visible, when a second person appears, or when the candidate keeps looking away.",
                  },
                  {
                    icon: Fingerprint,
                    title: "Across the process",
                    body: "Each test session is tied to the candidate's browser, and repeat applications are flagged.",
                  },
                ].map((item) => (
                  <li key={item.title} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background text-primary ring-1 ring-border">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <IntegrityReportPreview className="lg:ml-auto lg:max-w-md" />
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary">Everything in one place</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                The ATS is included. The screening is the point.
              </h2>
            </div>
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="bg-card p-6 transition-colors hover:bg-muted/40">
                  <f.icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-4 font-semibold">{f.title}</h3>
                  <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              ))}
            </div>

            {/* Comparison */}
            <div className="mt-16">
              <h3 className="text-xl font-semibold">One workflow instead of three tools</h3>
              <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[560px] text-sm">
                  <thead className="bg-muted/50 text-left">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium text-muted-foreground">What you need</th>
                      <th scope="col" className="px-5 py-3 text-center font-medium text-muted-foreground">Typical ATS</th>
                      <th scope="col" className="px-5 py-3 text-center font-medium text-muted-foreground">Testing platform</th>
                      <th scope="col" className="bg-primary/10 px-5 py-3 text-center font-semibold text-primary">HireVerse</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparison.map((c) => (
                      <tr key={c.row} className="border-t border-border">
                        <th scope="row" className="px-5 py-3.5 text-left font-medium">{c.row}</th>
                        <td className="px-5 py-3.5 text-center"><Mark value={c.ats} /></td>
                        <td className="px-5 py-3.5 text-center"><Mark value={c.tests} /></td>
                        <td className="bg-primary/5 px-5 py-3.5 text-center"><Mark value={c.hv} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-border bg-muted/40">
          <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
            <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Questions recruiters ask</h2>
            <div className="mt-10 divide-y divide-border rounded-2xl border border-border bg-card">
              {faqs.map((f) => (
                <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {f.q}
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_50%_100%,color-mix(in_oklch,var(--primary)_20%,transparent),transparent_70%)]"
          />
          <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Early access</p>
            <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
              Screen your next job's applicants with HireVerse.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-muted-foreground">
              We're onboarding our first agencies now. It's free during early access, and we'll help you set up your
              first job.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button size="lg" className="h-12 px-6 text-base shadow-lg shadow-primary/25" asChild>
                <Link href="/register">
                  Start free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <DemoVideoButton className="h-12 bg-background/60 px-6 text-base" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <Logo />
            <p className="text-sm text-muted-foreground">AI-verified shortlists for recruiters.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <Link href="/sign-in" className="hover:text-foreground">Sign in</Link>
            <Link href="/register" className="hover:text-foreground">Create account</Link>
            <Link href="/application-status" className="hover:text-foreground">Check application status</Link>
          </nav>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} HireVerse</p>
        </div>
      </footer>
    </div>
  )
}
