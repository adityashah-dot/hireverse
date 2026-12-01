import type React from "react"
import { Suspense } from "react"
import { AppShell } from "@/components/app-shell"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // AppShell uses useSearchParams(), which Next.js requires to sit inside a
  // Suspense boundary; without it every dashboard page fails `next build`.
  return (
    <Suspense fallback={null}>
      <AppShell>{children}</AppShell>
    </Suspense>
  )
}
