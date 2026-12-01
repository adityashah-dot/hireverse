import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "@/components/theme-provider"
import { Providers } from "@/components/providers"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })

const siteDescription =
  "AI-verified shortlists: resume matching, proctored skills tests and AI voice interviews in one hiring workflow."

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000"),
  title: {
    default: "HireVerse",
    template: "%s | HireVerse",
  },
  description: siteDescription,
  // Link previews (WhatsApp, LinkedIn, X, Slack). Regenerate with scripts/generate-brand-images.mjs
  openGraph: {
    type: "website",
    siteName: "HireVerse",
    title: "HireVerse: From 500 applicants to a shortlist you can trust",
    description: siteDescription,
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "HireVerse ranked shortlist with integrity checks" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "HireVerse: From 500 applicants to a shortlist you can trust",
    description: siteDescription,
    images: ["/brand/og-image.png"],
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1a1a" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${geistMono.variable} font-sans antialiased`}>
        <Providers>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            {children}
          </ThemeProvider>
        </Providers>
        <Analytics />
      </body>
    </html>
  )
}
