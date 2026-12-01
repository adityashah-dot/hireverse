"use client"

import { useCallback, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Coins, Check, Loader2, Receipt, Sparkles, AlertTriangle, ArrowDownLeft, ArrowUpRight, Gift, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import { rupees, perCredit, type CreditPack } from "@/lib/billing/packs"

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: any) => void) => void }
  }
}

type Tx = { id: string; delta: number; balanceAfter: number; reason: string; note: string | null; createdAt: string }
type BillingData = {
  credits: number
  usedLast30Days: number
  packs: CreditPack[]
  history: Tx[]
  payments: { id: string; packId: string; credits: number; amountPaise: number; razorpayPaymentId: string | null; paidAt: string }[]
  checkout: { configured: boolean; keyId: string | null }
}

const REASON: Record<string, { label: string; icon: typeof Coins }> = {
  signup_bonus: { label: "Free credits on sign-up", icon: Gift },
  purchase: { label: "Bought credits", icon: ArrowDownLeft },
  resume_parsed: { label: "Resume screened", icon: ArrowUpRight },
  refund: { label: "Refund", icon: RotateCcw },
  adjustment: { label: "Adjustment", icon: Coins },
}

function loadCheckout(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true)
  return new Promise((resolve) => {
    const s = document.createElement("script")
    s.src = "https://checkout.razorpay.com/v1/checkout.js"
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

function fmtDate(d: string) {
  return new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
}

export default function BillingPage() {
  const { toast } = useToast()
  const [data, setData] = useState<BillingData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [buying, setBuying] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/billing", { cache: "no-store" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Failed to load billing")
      setData(json.data)
      setError(null)
      window.dispatchEvent(new Event("credits:changed"))
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const buy = async (pack: CreditPack) => {
    setBuying(pack.id)
    try {
      const res = await fetch("/api/billing/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId: pack.id }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Could not start checkout")
      if (!(await loadCheckout()) || !window.Razorpay) throw new Error("Couldn't load Razorpay. Check your connection and try again.")

      const order = json.data
      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "HireVerse",
        description: `${pack.credits} screening credits`,
        prefill: order.prefill,
        theme: { color: "#10b981" },
        handler: async (resp: Record<string, string>) => {
          const v = await fetch("/api/billing/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resp),
          })
          const vj = await v.json().catch(() => ({}))
          if (v.ok) toast({ title: `${pack.credits} credits added`, description: `New balance: ${vj.data.credits} credits.` })
          else toast({ title: "Payment received, still confirming", description: "Your credits will appear within a minute.", variant: "destructive" })
          load()
        },
        modal: { ondismiss: () => setBuying(null) },
      })
      rzp.on("payment.failed", (r: any) => {
        toast({ title: "Payment failed", description: r?.error?.description || "No money was taken. Try again.", variant: "destructive" })
      })
      rzp.open()
    } catch (e) {
      toast({ title: "Couldn't start checkout", description: (e as Error).message, variant: "destructive" })
    } finally {
      setBuying(null)
    }
  }

  if (error) {
    return <p className="py-20 text-center text-sm text-muted-foreground">{error}</p>
  }
  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded-full" />
        <Skeleton className="h-36 rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}</div>
      </div>
    )
  }

  const low = data.credits <= 5
  const runway = data.usedLast30Days > 0 ? Math.floor(data.credits / (data.usedLast30Days / 30)) : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground">1 credit screens 1 resume. Duplicates and failed reads are refunded automatically.</p>
      </div>

      {/* Balance */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6",
          low ? "bg-tile-amber text-tile-amber-fg" : "bg-tile-emerald text-tile-emerald-fg",
        )}
      >
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/60 dark:bg-white/10">
            {low ? <AlertTriangle className="h-7 w-7" /> : <Coins className="h-7 w-7" />}
          </span>
          <div>
            <p className="text-sm font-medium opacity-80">Credits left</p>
            <p className="text-4xl font-semibold tabular-nums tracking-tight">{data.credits.toLocaleString("en-IN")}</p>
          </div>
        </div>
        <div className="text-sm sm:text-right">
          <p><span className="font-semibold tabular-nums">{data.usedLast30Days}</span> used in the last 30 days</p>
          <p className="opacity-80">
            {low ? "Running low. Top up so screening doesn't stop." : runway != null ? `About ${runway} days left at this pace` : "Upload resumes to start screening"}
          </p>
        </div>
      </motion.section>

      {!data.checkout.configured && (
        <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Payments aren&apos;t switched on yet.</span> Add <code className="rounded bg-muted px-1.5 py-0.5 text-xs">RAZORPAY_KEY_ID</code> and{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">RAZORPAY_KEY_SECRET</code> to <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.env</code>, then restart the server.
        </div>
      )}

      {/* Packs */}
      <div className="grid gap-4 md:grid-cols-3">
        {data.packs.map((pack, i) => (
          <motion.div
            key={pack.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * (i + 1) }}
            className={cn(
              "relative flex flex-col rounded-2xl border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-lift sm:p-6",
              pack.popular ? "border-primary/50 ring-1 ring-primary/30" : "border-border/70",
            )}
          >
            {pack.popular && (
              <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-soft">
                <Sparkles className="h-3 w-3" /> Best for agencies
              </span>
            )}
            <p className="text-sm font-medium text-muted-foreground">{pack.name}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">{rupees(pack.amountPaise)}</p>
            <p className="text-sm text-muted-foreground">{pack.credits.toLocaleString("en-IN")} credits · ₹{perCredit(pack)} per resume</p>
            <ul className="mt-5 flex-1 space-y-2 text-sm">
              {[`Screen ${pack.credits.toLocaleString("en-IN")} resumes with AI`, "Skills tests and integrity checks included", "Credits never expire"].map((f) => (
                <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{f}</li>
              ))}
            </ul>
            <Button
              className="mt-6 h-11 w-full"
              variant={pack.popular ? "default" : "outline"}
              onClick={() => buy(pack)}
              disabled={!!buying || !data.checkout.configured}
            >
              {buying === pack.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Buy {pack.credits} credits
            </Button>
          </motion.div>
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">Secure payment by Razorpay: UPI, cards, net banking and wallets.</p>

      {/* History */}
      <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Receipt className="h-4 w-4" /> Credit history</h2>
        {data.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-border/70">
            {data.history.map((t) => {
              const r = REASON[t.reason] ?? { label: t.reason, icon: Coins }
              const plus = t.delta > 0
              return (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", plus ? "bg-tile-emerald text-tile-emerald-fg" : "bg-muted text-muted-foreground")}>
                    <r.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{r.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{t.note ? `${t.note} · ` : ""}{fmtDate(t.createdAt)}</span>
                  </span>
                  <span className="text-right">
                    <span className={cn("block text-sm font-semibold tabular-nums", plus ? "text-primary" : "text-foreground")}>{plus ? "+" : ""}{t.delta}</span>
                    <span className="block text-[11px] tabular-nums text-muted-foreground">bal. {t.balanceAfter}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
