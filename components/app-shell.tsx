"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import {
  LayoutDashboard,
  Briefcase,
  Users,
  ClipboardCheck,
  BarChart3,
  Settings,
  Search,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  LogOut,
  User,
  Kanban,
  Video,
  Sparkles,
  Calendar,
  Command,
  Plus,
  LayoutGrid,
  ScanSearch,
  ArrowRight,
  Wallet,
  Coins,
} from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useAppStore } from "@/lib/store"
import { signOut, useSession } from "next-auth/react"

const departments = ["Engineering", "Design", "Data", "Marketing", "Sales", "HR"]

type NavItem = { name: string; href: string; icon: React.ComponentType<{ className?: string }> }

const navigation: NavItem[] = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Jobs", href: "/jobs", icon: Briefcase },
  { name: "Candidates", href: "/candidates", icon: Users },
  { name: "Pipeline", href: "/pipeline", icon: Kanban },
  { name: "Assessments", href: "/assessments", icon: ClipboardCheck },
  { name: "Interviews", href: "/interviews", icon: Video },
  { name: "Calendar", href: "/calendar", icon: Calendar },
  { name: "AI Insights", href: "/ai-insights", icon: Sparkles },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Billing", href: "/billing", icon: Wallet },
]
const settingsItem: NavItem = { name: "Settings", href: "/settings", icon: Settings }

// Mobile bottom bar: the four most-used pages + "More"
const mobileTabs: NavItem[] = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Jobs", href: "/jobs", icon: Briefcase },
  { name: "Candidates", href: "/candidates", icon: Users },
  { name: "Interviews", href: "/interviews", icon: Video },
]

const shortcuts = [
  { key: "D", label: "Overview", href: "/dashboard" },
  { key: "J", label: "Jobs", href: "/jobs" },
  { key: "C", label: "Candidates", href: "/candidates" },
  { key: "P", label: "Pipeline", href: "/pipeline" },
  { key: "A", label: "Assessments", href: "/assessments" },
  { key: "I", label: "AI Insights", href: "/ai-insights" },
  { key: "R", label: "Reports", href: "/reports" },
]

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/")
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "U"
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { resolvedTheme, setTheme } = useTheme()
  const { sidebarCollapsed, toggleSidebar } = useAppStore()
  const [moreOpen, setMoreOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { data: session } = useSession()

  useEffect(() => { setMounted(true) }, [])

  // Credits chip: refreshed on navigation, on tab focus, and when a page announces a change
  const [credits, setCredits] = useState<number | null>(null)
  useEffect(() => {
    const load = () =>
      fetch("/api/billing/balance", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => j && setCredits(j.data.credits))
        .catch(() => {})
    load()
    const onVisible = () => { if (!document.hidden) load() }
    window.addEventListener("credits:changed", load)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.removeEventListener("credits:changed", load)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [pathname])
  // Close the mobile "More" sheet whenever the route changes
  useEffect(() => { setMoreOpen(false) }, [pathname])

  // false during SSR to avoid a hydration mismatch; the stored value after mount
  const collapsed = mounted ? sidebarCollapsed : false
  const isDark = mounted && resolvedTheme === "dark"

  const currentDept = searchParams.get("department") || "all"
  const handleDepartmentChange = (dept: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (dept === "all") params.delete("department")
    else params.set("department", dept)
    const qs = params.toString()
    router.push(pathname + (qs ? `?${qs}` : ""))
  }

  const currentUser = {
    name: session?.user?.name || "User",
    email: session?.user?.email || "",
    role: (session?.user as any)?.role?.toLowerCase() || "recruiter",
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCommandOpen(true)
        return
      }
      if (!commandOpen) return
      const target = e.target as HTMLElement | null
      if (target?.tagName === "INPUT") return
      const shortcut = shortcuts.find((s) => s.key.toLowerCase() === e.key.toLowerCase())
      if (shortcut) {
        e.preventDefault()
        router.push(shortcut.href)
        setCommandOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [commandOpen, router])

  const userMenu = (
    <DropdownMenuContent align="end" className="w-60 rounded-2xl p-1.5">
      <DropdownMenuLabel className="font-normal">
        <p className="text-sm font-medium truncate">{currentUser.name}</p>
        <p className="text-xs text-muted-foreground truncate">{currentUser.email}</p>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem className="rounded-lg" onClick={() => router.push("/settings")}>
        <User className="mr-2 h-4 w-4" /> Profile
      </DropdownMenuItem>
      <DropdownMenuItem className="rounded-lg" onClick={() => router.push("/settings")}>
        <Settings className="mr-2 h-4 w-4" /> Settings
      </DropdownMenuItem>
      <DropdownMenuItem className="rounded-lg" onClick={() => setTheme(isDark ? "light" : "dark")}>
        {isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
        {isDark ? "Light mode" : "Dark mode"}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem className="rounded-lg text-destructive focus:text-destructive" onClick={() => signOut({ callbackUrl: "/sign-in" })}>
        <LogOut className="mr-2 h-4 w-4" /> Sign out
      </DropdownMenuItem>
    </DropdownMenuContent>
  )

  return (
    <div
      className="min-h-screen bg-background"
      style={{ ["--sidebar-w" as string]: collapsed ? "84px" : "248px" }}
    >
      {/* ── Command palette ── */}
      <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
        <DialogContent className="p-0 gap-0 max-w-lg overflow-hidden rounded-2xl">
          <DialogTitle className="sr-only">Search and quick navigation</DialogTitle>
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <Search className="h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Type a command or search…"
                className="border-0 p-0 h-auto shadow-none bg-transparent focus-visible:ring-0 text-base"
                autoFocus
              />
            </div>
          </div>
          <div className="p-2 max-h-[320px] overflow-y-auto">
            <p className="text-xs font-medium text-muted-foreground px-3 py-1.5">Quick navigation</p>
            {shortcuts.map((s) => (
              <button
                key={s.key}
                onClick={() => { router.push(s.href); setCommandOpen(false) }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-muted transition-colors"
              >
                <span className="text-sm">{s.label}</span>
                <kbd className="px-2 py-0.5 rounded-md bg-muted text-xs font-mono">{s.key}</kbd>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Desktop sidebar (md and up) ── */}
      <aside
        className="hidden md:flex fixed inset-y-0 left-0 z-40 flex-col bg-sidebar transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden"
        style={{ width: "var(--sidebar-w)" }}
      >
        <div className="flex h-16 items-center gap-2.5 px-5 shrink-0">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0" aria-label="HireVerse home">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary shadow-soft">
              <ClipboardCheck className="h-5 w-5 text-primary-foreground" />
            </span>
            <span className={cn("font-semibold tracking-tight whitespace-nowrap transition-opacity duration-200", collapsed && "opacity-0")}>
              HireVerse
            </span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pt-2 pb-4" aria-label="Main">
          <ul className="space-y-1">
            {navigation.map((item) => {
              const active = isActivePath(pathname, item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={collapsed ? item.name : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex h-10 items-center gap-3 rounded-full px-3.5 text-sm font-medium transition-all duration-200",
                      active
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft"
                        : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-soft",
                    )}
                  >
                    <item.icon className="h-[18px] w-[18px] shrink-0" />
                    <span className={cn("whitespace-nowrap transition-opacity duration-200", collapsed && "opacity-0")}>{item.name}</span>
                  </Link>
                </li>
              )
            })}
          </ul>

          <div className={cn("mt-6 transition-opacity duration-200", (collapsed || pathname === "/dashboard") && "opacity-0 pointer-events-none")} aria-hidden={collapsed || pathname === "/dashboard"}>
            <div className="rounded-2xl bg-foreground p-4 text-background shadow-lift">
              <ScanSearch className="h-5 w-5 text-primary" />
              <p className="mt-2 text-sm font-semibold leading-snug">Screen a job</p>
              <p className="mt-1 text-xs opacity-70 leading-relaxed">Drop in resumes, get a ranked, verified shortlist.</p>
              <Link
                href="/jobs"
                className="mt-3 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-transform hover:translate-x-0.5"
              >
                Pick a job <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </nav>

        <div className="shrink-0 px-3 pb-4 space-y-1">
          <Link
            href={settingsItem.href}
            title={collapsed ? settingsItem.name : undefined}
            className={cn(
              "flex h-10 items-center gap-3 rounded-full px-3.5 text-sm font-medium transition-all duration-200",
              isActivePath(pathname, settingsItem.href)
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft"
                : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-soft",
            )}
          >
            <Settings className="h-[18px] w-[18px] shrink-0" />
            <span className={cn("whitespace-nowrap transition-opacity duration-200", collapsed && "opacity-0")}>Settings</span>
          </Link>
          <button
            onClick={toggleSidebar}
            className="flex h-10 w-full items-center gap-3 rounded-full px-3.5 text-sm font-medium text-muted-foreground transition-all duration-200 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-soft"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px] shrink-0" /> : <PanelLeftClose className="h-[18px] w-[18px] shrink-0" />}
            <span className={cn("whitespace-nowrap transition-opacity duration-200", collapsed && "opacity-0")}>Collapse</span>
          </button>
        </div>
      </aside>

      {/* ── Main column ── */}
      <div className="min-w-0 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:pl-[var(--sidebar-w)]">
        <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
          <div className="flex h-16 items-center gap-2 sm:gap-3 px-4 md:px-6 lg:px-8">
            {/* Mobile logo */}
            <Link href="/dashboard" className="flex md:hidden items-center gap-2 mr-auto" aria-label="HireVerse home">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary">
                <ClipboardCheck className="h-4 w-4 text-primary-foreground" />
              </span>
              <span className="font-semibold tracking-tight">HireVerse</span>
            </Link>

            {/* Search pill */}
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex flex-1 max-w-md items-center gap-2 h-10 px-4 rounded-full bg-card border border-border/70 shadow-soft text-left transition-shadow hover:shadow-lift"
            >
              <Search className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground flex-1 truncate">Search candidates, jobs…</span>
              <kbd className="hidden lg:flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground">
                <Command className="h-3 w-3" />K
              </kbd>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2 md:ml-auto">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden rounded-full"
                onClick={() => setCommandOpen(true)}
                aria-label="Search"
              >
                <Search className="h-5 w-5" />
              </Button>

              <Select value={currentDept} onValueChange={handleDepartmentChange}>
                <SelectTrigger className="hidden lg:flex w-40 h-10 rounded-full border-border/70 shadow-soft text-sm">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="all">All departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept.toLowerCase()}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {credits != null && (
                <Link
                  href="/billing"
                  title="Screening credits (1 credit = 1 resume)"
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-medium shadow-soft transition-shadow hover:shadow-lift",
                    credits <= 5
                      ? "border-amber-300 bg-tile-amber text-tile-amber-fg"
                      : "border-border/70 bg-card text-foreground",
                  )}
                >
                  <Coins className="h-4 w-4" />
                  <span className="tabular-nums">{credits.toLocaleString("en-IN")}</span>
                  <span className="hidden xl:inline text-muted-foreground font-normal">credits</span>
                </Link>
              )}

              <Button asChild className="hidden sm:inline-flex h-10 px-4 shadow-soft">
                <Link href="/jobs?new=1"><Plus className="h-4 w-4" />New job</Link>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="rounded-full bg-card border border-border/70 shadow-soft h-10 w-10 hidden sm:inline-flex"
                onClick={() => router.push("/notifications")}
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="rounded-full ring-offset-2 ring-offset-background transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Account menu">
                    <Avatar className="h-10 w-10 border border-border/70 shadow-soft">
                      <AvatarFallback className="bg-tile-amber text-tile-amber-fg text-sm font-semibold">
                        {initials(currentUser.name)}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                {userMenu}
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="px-4 pt-2 pb-28 md:px-6 md:pb-10 lg:px-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[1400px]"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* ── Mobile bottom navigation ── */}
      <nav
        className="md:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pointer-events-none"
        aria-label="Main"
      >
        <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-border/70 bg-card/95 px-2 py-1.5 shadow-lift backdrop-blur-xl">
          {mobileTabs.map((item) => {
            const active = isActivePath(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-tab"
                    className="absolute inset-0 rounded-full bg-accent"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <item.icon className="relative h-5 w-5" />
                <span className="relative">{item.name}</span>
              </Link>
            )
          })}
          <button
            onClick={() => setMoreOpen(true)}
            className="flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-medium text-muted-foreground"
          >
            <LayoutGrid className="h-5 w-5" />
            More
          </button>
        </div>
      </nav>

      {/* ── Mobile "More" sheet ── */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl border-0 px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-2 md:hidden">
          <div className="mx-auto mt-1 mb-2 h-1.5 w-10 rounded-full bg-muted" />
          <SheetHeader className="px-1 pb-1 text-left">
            <SheetTitle>All pages</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-3 gap-2">
            {[...navigation, settingsItem].map((item) => {
              const active = isActivePath(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-medium transition-colors",
                    active ? "border-primary/30 bg-accent text-accent-foreground" : "border-border/70 bg-card text-foreground hover:bg-muted",
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </div>
          <Button asChild className="mt-3 h-11 w-full">
            <Link href="/jobs?new=1"><Plus className="h-4 w-4" />New job</Link>
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  )
}
