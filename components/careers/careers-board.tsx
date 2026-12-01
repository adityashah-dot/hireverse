"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { MapPin, Clock, Wallet, Search, Sparkles, Building2, ChevronRight, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ThemeToggle } from "@/components/theme-toggle"
import { publicApi } from "@/lib/api"

type PublicCompany = { name: string; slug: string; logo?: string | null; website?: string | null; industry?: string | null }

function formatSalary(job: any) {
  const currency = job.salaryCurrency || ""
  const k = (n: number) => `${(n / 1000).toFixed(0)}k`
  if (job.salaryMin && job.salaryMax) return `${currency} ${k(job.salaryMin)} – ${k(job.salaryMax)}`.trim()
  if (job.salaryMin) return `From ${currency} ${k(job.salaryMin)}`.trim()
  return "Competitive"
}

/** Public, per-company job board shown at /careers/[companySlug]. */
export function CareersBoard({ companySlug }: { companySlug: string }) {
  const [searchQuery, setSearchQuery] = useState("")
  const [department, setDepartment] = useState("all")
  const [location, setLocation] = useState("all")
  const [allJobs, setAllJobs] = useState<any[]>([])
  const [company, setCompany] = useState<PublicCompany | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "not-found" | "error">("loading")

  useEffect(() => {
    publicApi
      .listJobs({ company: companySlug, limit: "100" })
      .then((res) => {
        setAllJobs(res.data || [])
        setCompany(res.company)
        setStatus("ready")
      })
      .catch((err: Error) => setStatus(/not found/i.test(err.message) ? "not-found" : "error"))
  }, [companySlug])

  const q = searchQuery.toLowerCase()
  const filteredJobs = allJobs.filter((job) => {
    const matchesSearch = job.title.toLowerCase().includes(q) || (job.description || "").toLowerCase().includes(q)
    const matchesDepartment = department === "all" || job.department === department
    const matchesLocation = location === "all" || (job.location || "").includes(location)
    return matchesSearch && matchesDepartment && matchesLocation
  })

  const departments = [...new Set(allJobs.map((job: any) => job.department).filter(Boolean))] as string[]
  const locations = [...new Set(allJobs.map((job: any) => (job.location || "").split(",")[0].trim()).filter(Boolean))] as string[]

  if (status === "not-found" || status === "error") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-foreground mb-2">
            {status === "not-found" ? "Careers page not found" : "Something went wrong"}
          </h1>
          <p className="text-muted-foreground">
            {status === "not-found"
              ? "This link doesn't match any company. Please check the link you were given."
              : "We couldn't load the open positions. Please try again in a moment."}
          </p>
        </div>
      </div>
    )
  }

  const companyName = company?.name || ""

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-border/50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {company?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={company.logo} alt="" className="w-9 h-9 rounded-xl object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-primary-foreground" />
              </div>
            )}
            <span className="font-bold text-xl text-foreground">{companyName || "Careers"}</span>
          </div>
          <div className="flex items-center gap-3">
            {company?.website && (
              <Button variant="ghost" size="sm" asChild>
                <a href={company.website} target="_blank" rel="noopener noreferrer">
                  <Globe className="w-4 h-4 mr-1.5" />
                  Website
                </a>
              </Button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative py-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent" />
        <div className="relative max-w-6xl mx-auto px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Building2 className="w-4 h-4" />
              {company?.industry || "We're hiring"}
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 text-balance">
              {companyName ? (
                <>
                  Careers at <span className="text-primary">{companyName}</span>
                </>
              ) : (
                "Open positions"
              )}
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-pretty">
              Find a role that fits you and apply in a few minutes.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 border-b border-border/50 bg-muted/30 sticky top-16 z-30 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search positions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-background"
              />
            </div>
            <Select value={department} onValueChange={setDepartment}>
              <SelectTrigger className="w-full md:w-48 bg-background">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger className="w-full md:w-48 bg-background">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map((loc) => (
                  <SelectItem key={loc} value={loc}>
                    {loc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Job Listings */}
      <section className="py-12">
        <div className="max-w-6xl mx-auto px-6">
          <div className="mb-6">
            <p className="text-sm text-muted-foreground">
              {status === "loading" ? (
                "Loading open positions..."
              ) : (
                <>
                  Showing <span className="font-medium text-foreground">{filteredJobs.length}</span> open positions
                </>
              )}
            </p>
          </div>

          <div className="space-y-4">
            {filteredJobs.map((job, index) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(index, 10) * 0.05 }}
              >
                <Link href={`/apply/${job.slug}`}>
                  <Card className="p-6 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 group cursor-pointer">
                    <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                            {job.title}
                          </h3>
                          {job.department && (
                            <Badge variant="secondary" className="text-xs">
                              {job.department}
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" />
                            {job.location}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            {job.experienceLevel}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5" />
                            {formatSalary(job)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="hidden md:flex flex-wrap gap-1.5">
                          {(job.skills || []).slice(0, 3).map((skill: string) => (
                            <Badge key={skill} variant="outline" className="text-xs font-normal">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>

          {status === "ready" && filteredJobs.length === 0 && (
            <div className="text-center py-20">
              <p className="text-muted-foreground">
                {allJobs.length === 0 ? "There are no open positions right now. Check back soon!" : "No positions found matching your criteria."}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>Powered by HireVerse</span>
          </div>
          <div>
            © {new Date().getFullYear()} {companyName}
          </div>
        </div>
      </footer>
    </div>
  )
}
