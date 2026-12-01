"use client"

import { useState } from "react"
import Link from "next/link"
import { Play, ArrowRight, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

/**
 * Set NEXT_PUBLIC_DEMO_VIDEO_URL to a YouTube / Vimeo / Loom link, or to a video file
 * (e.g. put demo.mp4 in /public and use "/demo.mp4"). Restart the dev server after changing it.
 */
const DEMO_VIDEO_URL = process.env.NEXT_PUBLIC_DEMO_VIDEO_URL || ""

type Source = { kind: "iframe"; src: string } | { kind: "video"; src: string } | null

function resolveSource(url: string): Source {
  if (!url) return null
  try {
    const u = new URL(url, "http://local")
    const host = u.hostname.replace(/^www\./, "")
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).pop()
      if (id) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` }
    }
    if (host === "youtu.be") {
      return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed${u.pathname}?autoplay=1&rel=0` }
    }
    if (host === "vimeo.com") {
      return { kind: "iframe", src: `https://player.vimeo.com/video${u.pathname}?autoplay=1` }
    }
    if (host === "loom.com" && u.pathname.startsWith("/share/")) {
      return { kind: "iframe", src: `https://www.loom.com/embed/${u.pathname.split("/")[2]}?autoplay=1` }
    }
  } catch {
    /* fall through to a plain video file */
  }
  return { kind: "video", src: url }
}

export function DemoVideoButton({ className, label = "Watch demo" }: { className?: string; label?: string }) {
  const [open, setOpen] = useState(false)
  const source = resolveSource(DEMO_VIDEO_URL)

  return (
    <>
      <Button variant="outline" size="lg" className={className} onClick={() => setOpen(true)}>
        <Play className="mr-2 h-4 w-4 fill-current" />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden gap-0">
          <DialogTitle className="sr-only">HireVerse product demo</DialogTitle>
          <DialogDescription className="sr-only">
            A short walkthrough of screening candidates with HireVerse.
          </DialogDescription>
          <div className="aspect-video w-full bg-black">
            {open && source?.kind === "iframe" && (
              <iframe
                src={source.src}
                title="HireVerse product demo"
                className="h-full w-full"
                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen
              />
            )}
            {open && source?.kind === "video" && (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video src={source.src} className="h-full w-full" controls autoPlay playsInline />
            )}
            {!source && (
              <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-primary/20 via-background to-background p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <Video className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-foreground">The demo video is on its way</p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    In the meantime, the quickest way to see HireVerse is to try it. Setup takes about 10 minutes.
                  </p>
                </div>
                <Button asChild>
                  <Link href="/register">
                    Start free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
