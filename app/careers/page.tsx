import Link from "next/link"
import { Sparkles, Link2 } from "lucide-react"
import { Button } from "@/components/ui/button"

// Each company has its own careers page at /careers/[companySlug]; jobs from
// different companies are never listed together.
export default function CareersIndexPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-lg">
        <div className="mx-auto mb-6 w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
          <Link2 className="w-6 h-6 text-primary" />
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-3">Looking for a job?</h1>
        <p className="text-muted-foreground mb-8">
          Each company on HireVerse has its own careers page. Open the careers link the company shared with you to see
          their open positions and apply.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" asChild>
            <Link href="/application-status">Check application status</Link>
          </Button>
          <Button asChild>
            <Link href="/sign-in">Employer login</Link>
          </Button>
        </div>
        <p className="mt-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="w-4 h-4 text-primary" />
          Powered by HireVerse
        </p>
      </div>
    </div>
  )
}
