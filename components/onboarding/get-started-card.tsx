"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { Check, ChevronRight, X, Rocket } from "lucide-react"
import { cn } from "@/lib/utils"

export interface OnboardingState {
  createdJob: boolean
  publishedJob: boolean
  addedCandidates: boolean
  sentTest: boolean
  sharedShortlist: boolean
}

const STEPS: { key: keyof OnboardingState; title: string; detail: string; href: string; cta: string }[] = [
  { key: "createdJob", title: "Create your first job", detail: "Title, skills and a short description. The AI uses them to screen.", href: "/jobs?new=1", cta: "Create job" },
  { key: "publishedJob", title: "Publish it", detail: "Your careers page link starts taking applications.", href: "/jobs", cta: "Go to jobs" },
  { key: "addedCandidates", title: "Add candidates", detail: "Drop in resumes on Screen applicants, or share the careers link.", href: "/jobs", cta: "Add resumes" },
  { key: "sentTest", title: "Send the skills test", detail: "One click sends a proctored test to your best matches.", href: "/jobs", cta: "Send tests" },
  { key: "sharedShortlist", title: "Share a shortlist with your client", detail: "A read-only link with scores and integrity checks.", href: "/jobs", cta: "Share" },
]

const DISMISS_KEY = "hv:get-started-dismissed"

export function GetStartedCard({ state }: { state?: OnboardingState | null }) {
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    try { setDismissed(localStorage.getItem(DISMISS_KEY) === "1") } catch { setDismissed(false) }
  }, [])

  if (!state) return null
  const done = STEPS.filter((s) => state[s.key]).length
  const allDone = done === STEPS.length
  const next = STEPS.find((s) => !state[s.key])

  const dismiss = () => {
    setDismissed(true)
    try { localStorage.setItem(DISMISS_KEY, "1") } catch {}
  }

  return (
    <AnimatePresence initial={false}>
      {!dismissed && !allDone && (
        <motion.section
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
          aria-label="Get started"
        >
          <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tile-emerald text-tile-emerald-fg">
                  <Rocket className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-semibold">Get your first verified shortlist</h2>
                  <p className="text-xs text-muted-foreground">{done} of {STEPS.length} done · about 10 minutes</p>
                </div>
              </div>
              <button onClick={dismiss} className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="Hide checklist">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${(done / STEPS.length) * 100}%` }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>

            <ol className="mt-4 grid gap-2 md:grid-cols-5">
              {STEPS.map((s, i) => {
                const isDone = state[s.key]
                const isNext = next?.key === s.key
                return (
                  <li key={s.key}>
                    <Link
                      href={s.href}
                      className={cn(
                        "group flex h-full items-start gap-3 rounded-xl border p-3 transition-all md:flex-col md:gap-2",
                        isDone && "border-transparent bg-muted/50",
                        isNext && "border-primary/40 bg-accent/60 shadow-soft hover:shadow-lift",
                        !isDone && !isNext && "border-border/70 hover:bg-muted/50",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                          isDone ? "bg-primary text-primary-foreground" : isNext ? "bg-foreground text-background" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm font-medium leading-snug", isDone && "text-muted-foreground line-through decoration-muted-foreground/40")}>
                          {s.title}
                        </span>
                        {!isDone && <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{s.detail}</span>}
                        {isNext && (
                          <span className="mt-2 inline-flex items-center gap-0.5 text-xs font-medium text-primary">
                            {s.cta} <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
