"use client"

import { useEffect, useMemo, useState } from "react"
import { Share2, Copy, ExternalLink, Loader2, Star, MessageCircle, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { IntegrityBadge } from "@/components/integrity/integrity-report"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { IntegrityReport } from "@/lib/integrity"

export interface ShareableRow {
  rank: number
  fitScore: number | null
  recommended: boolean
  tested: boolean
  candidate: { id: string; name: string; integrity: IntegrityReport }
}

const DAY_OPTIONS = [7, 14, 30]
const MAX = 25

export function ShareShortlistDialog({ jobId, jobTitle, rows }: { jobId: string; jobTitle: string; rows: ShareableRow[] }) {
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [days, setDays] = useState(14)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null)
  const [copied, setCopied] = useState(false)

  // Default selection: recommended candidates, or else the top 5 tested ones
  const defaults = useMemo(() => {
    const rec = rows.filter((r) => r.recommended)
    return (rec.length ? rec : rows.filter((r) => r.tested).slice(0, 5)).map((r) => r.candidate.id)
  }, [rows])

  useEffect(() => {
    if (open) {
      setPicked(new Set(defaults))
      setLink(null)
      setCopied(false)
    }
  }, [open, defaults])

  const toggle = (id: string) =>
    setPicked((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else if (n.size < MAX) n.add(id)
      return n
    })

  const create = async () => {
    setBusy(true)
    try {
      // Keep the client's view in shortlist rank order
      const candidateIds = rows.filter((r) => picked.has(r.candidate.id)).map((r) => r.candidate.id)
      const res = await fetch(`/api/jobs/${jobId}/screen/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateIds, days, note: note.trim() || undefined }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || "Could not create the link")
      setLink(json.data)
    } catch (e) {
      toast({ title: "Could not create the link", description: (e as Error).message, variant: "destructive" })
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    if (!link) return
    await navigator.clipboard.writeText(link.url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const whatsapp = link
    ? `https://wa.me/?text=${encodeURIComponent(`Shortlist for ${jobTitle} (${picked.size} candidates): ${link.url}`)}`
    : "#"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={!rows.length}>
          <Share2 className="mr-2 h-4 w-4" />Share with client
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg rounded-2xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3">
          <DialogTitle>Share shortlist with your client</DialogTitle>
          <DialogDescription>
            A read-only page with scores, skills and integrity checks. Candidate emails and phone numbers are never shown.
          </DialogDescription>
        </DialogHeader>

        {!link ? (
          <>
            <div className="max-h-[42vh] overflow-y-auto border-y border-border px-3 py-2">
              {rows.map((r) => {
                const on = picked.has(r.candidate.id)
                return (
                  <label
                    key={r.candidate.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                      on ? "bg-accent" : "hover:bg-muted/60",
                    )}
                  >
                    <Checkbox checked={on} onCheckedChange={() => toggle(r.candidate.id)} />
                    <span className="w-5 text-xs tabular-nums text-muted-foreground">{r.rank}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <span className="truncate">{r.candidate.name}</span>
                        {r.recommended && <Star className="h-3.5 w-3.5 shrink-0 fill-emerald-500 text-emerald-500" />}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Fit {r.fitScore ?? "–"}{r.tested ? "" : " · not tested yet"}
                      </span>
                    </span>
                    <IntegrityBadge report={r.candidate.integrity} />
                  </label>
                )
              })}
            </div>

            <div className="space-y-4 px-6 py-4">
              <div>
                <Label htmlFor="share-note" className="text-xs text-muted-foreground">Note for your client (optional)</Label>
                <Textarea
                  id="share-note"
                  value={note}
                  maxLength={300}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Here are the 4 strongest candidates for the role. Happy to set up interviews this week."
                  className="mt-1.5 min-h-[72px]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Link works for</span>
                  <div className="flex rounded-full border border-border bg-muted/50 p-0.5">
                    {DAY_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDays(d)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                          days === d ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {d} days
                      </button>
                    ))}
                  </div>
                </div>
                <Button onClick={create} disabled={!picked.size || busy}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Share2 className="mr-2 h-4 w-4" />}
                  Create link ({picked.size})
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4 px-6 pb-6">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-2 pl-3">
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{link.url}</span>
              <Button size="sm" variant="secondary" onClick={copy}>
                {copied ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" asChild>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 h-4 w-4" />WhatsApp</a>
              </Button>
              <Button variant="outline" asChild>
                <a href={link.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Preview</a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Works until {new Date(link.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.
              Anyone with the link can view it. Scores shown are as they are when your client opens it.
            </p>
            <Button variant="ghost" className="w-full" onClick={() => setLink(null)}>Make another link</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
