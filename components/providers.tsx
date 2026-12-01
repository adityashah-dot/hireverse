"use client"

import { SessionProvider } from "next-auth/react"
import { I18nProvider } from "@/lib/i18n"
import { Toaster } from "@/components/ui/toaster"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <I18nProvider>
        {children}
        <Toaster />
      </I18nProvider>
    </SessionProvider>
  )
}
