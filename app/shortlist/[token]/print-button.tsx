"use client"

import { Download } from "lucide-react"

/** "Save as PDF" uses the browser's print dialog; the page has print styles. */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-shadow hover:shadow-md print:hidden"
    >
      <Download className="h-4 w-4" /> Save as PDF
    </button>
  )
}
