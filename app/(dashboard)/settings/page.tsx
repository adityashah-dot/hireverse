"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Building2, Bell, Shield, UsersIcon, Trash2, Save, Mail, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/page-header"
import { useToast } from "@/hooks/use-toast"
import { settingsApi } from "@/lib/api"

// Every control on this page is persisted via /api/settings and read by the app:
// - Assessment defaults → /api/assessments/send (duration, link expiry) and submit (passing score)
// - Notifications → recruiter emails in /api/public/apply and assessment / AI-interview completion
// - Sender name / reply-to → candidate-facing emails (companySender in lib/email.ts)
type SettingsState = {
  companyName: string
  companyWebsite: string
  defaultAssessmentDuration: number
  passingScore: number
  assessmentLinkExpiryDays: number
  notifyOnNewApplication: boolean
  notifyOnAssessmentComplete: boolean
  senderName: string
  replyToEmail: string
}

const DEFAULTS: SettingsState = {
  companyName: "",
  companyWebsite: "",
  defaultAssessmentDuration: 60,
  passingScore: 70,
  assessmentLinkExpiryDays: 1,
  notifyOnNewApplication: true,
  notifyOnAssessmentComplete: true,
  senderName: "",
  replyToEmail: "",
}

export default function SettingsPage() {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [settings, setSettings] = useState<SettingsState>(DEFAULTS)

  const set = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) =>
    setSettings((prev) => ({ ...prev, [key]: value }))

  useEffect(() => {
    settingsApi
      .get()
      .then((res) => {
        const company = res.data
        const s = company?.settings
        setSettings({
          companyName: company?.name || "",
          companyWebsite: company?.website || "",
          defaultAssessmentDuration: s?.defaultAssessmentDuration ?? DEFAULTS.defaultAssessmentDuration,
          passingScore: s?.passingScore ?? DEFAULTS.passingScore,
          assessmentLinkExpiryDays: s?.assessmentLinkExpiryDays ?? DEFAULTS.assessmentLinkExpiryDays,
          notifyOnNewApplication: s?.notifyOnNewApplication ?? true,
          notifyOnAssessmentComplete: s?.notifyOnAssessmentComplete ?? true,
          senderName: s?.senderName && s.senderName !== "HireVerse Team" ? s.senderName : "",
          replyToEmail: s?.replyToEmail || "",
        })
      })
      .catch(() => toast({ title: "Failed to load settings", variant: "destructive" }))
      .finally(() => setIsLoading(false))
  }, [toast])

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword) {
      toast({ title: "Missing fields", description: "Please fill in all password fields", variant: "destructive" })
      return
    }
    if (newPassword.length < 8) {
      toast({ title: "Weak password", description: "New password must be at least 8 characters", variant: "destructive" })
      return
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Mismatch", description: "New passwords do not match", variant: "destructive" })
      return
    }
    setIsChangingPassword(true)
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to change password")
      toast({ title: "Password changed", description: "Your password has been updated successfully" })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" })
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await settingsApi.update({
        companyName: settings.companyName,
        companyWebsite: settings.companyWebsite,
        defaultAssessmentDuration: Number(settings.defaultAssessmentDuration),
        passingScore: Number(settings.passingScore),
        assessmentLinkExpiryDays: Number(settings.assessmentLinkExpiryDays),
        notifyOnNewApplication: settings.notifyOnNewApplication,
        notifyOnAssessmentComplete: settings.notifyOnAssessmentComplete,
        senderName: settings.senderName.trim() || "HireVerse Team",
        replyToEmail: settings.replyToEmail.trim(),
      })
      toast({ title: "Settings saved", description: "Your changes have been saved successfully" })
    } catch (err: any) {
      toast({ title: "Failed to save", description: err.message, variant: "destructive" })
    } finally {
      setIsSaving(false)
    }
  }

  const SaveButton = () => (
    <div className="flex justify-end">
      <Button onClick={handleSave} disabled={isSaving || isLoading}>
        <Save className="mr-2 h-4 w-4" />
        {isSaving ? "Saving..." : "Save Changes"}
      </Button>
    </div>
  )

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Manage your account and application preferences" />

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="general" className="gap-2">
            <Building2 className="h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="email" className="gap-2">
            <Mail className="h-4 w-4" />
            Email
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
          <TabsTrigger value="team" className="gap-2">
            <UsersIcon className="h-4 w-4" />
            Team
          </TabsTrigger>
        </TabsList>

        {/* General */}
        <TabsContent value="general" className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle>Company Information</CardTitle>
                <CardDescription>Shown to candidates on your careers page and in emails</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={settings.companyName}
                    disabled={isLoading}
                    onChange={(e) => set("companyName", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companyWebsite">Company Website</Label>
                  <Input
                    id="companyWebsite"
                    type="url"
                    placeholder="https://example.com"
                    value={settings.companyWebsite}
                    disabled={isLoading}
                    onChange={(e) => set("companyWebsite", e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <CardHeader>
                <CardTitle>Assessment Configuration</CardTitle>
                <CardDescription>Defaults used whenever you send an assessment without choosing otherwise</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="assessmentDuration">Default Assessment Duration (minutes, 10–180)</Label>
                  <Input
                    id="assessmentDuration"
                    type="number"
                    min={10}
                    max={180}
                    value={settings.defaultAssessmentDuration}
                    disabled={isLoading}
                    onChange={(e) => set("defaultAssessmentDuration", Number(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="passingScore">Minimum Passing Score (%)</Label>
                  <Input
                    id="passingScore"
                    type="number"
                    min={1}
                    max={100}
                    value={settings.passingScore}
                    disabled={isLoading}
                    onChange={(e) => set("passingScore", Number(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assessmentExpiry">Assessment Link Expiry (days, 1–7)</Label>
                  <Input
                    id="assessmentExpiry"
                    type="number"
                    min={1}
                    max={7}
                    value={settings.assessmentLinkExpiryDays}
                    disabled={isLoading}
                    onChange={(e) => set("assessmentLinkExpiryDays", Number(e.target.value))}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <SaveButton />
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle>Email Notifications</CardTitle>
                <CardDescription>Emails sent to your company admin</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>New applications</Label>
                    <p className="text-sm text-muted-foreground">Email me when a candidate applies to one of our jobs</p>
                  </div>
                  <Switch
                    checked={settings.notifyOnNewApplication}
                    disabled={isLoading}
                    onCheckedChange={(checked) => set("notifyOnNewApplication", checked)}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Assessments &amp; AI interviews completed</Label>
                    <p className="text-sm text-muted-foreground">Email me the score when a candidate finishes</p>
                  </div>
                  <Switch
                    checked={settings.notifyOnAssessmentComplete}
                    disabled={isLoading}
                    onCheckedChange={(checked) => set("notifyOnAssessmentComplete", checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <SaveButton />
        </TabsContent>

        {/* Email */}
        <TabsContent value="email" className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle>Candidate Email Settings</CardTitle>
                <CardDescription>How emails to candidates appear in their inbox</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="senderName">Sender Name</Label>
                  <Input
                    id="senderName"
                    placeholder={settings.companyName ? `${settings.companyName} Hiring Team` : "Your Company Hiring Team"}
                    value={settings.senderName}
                    disabled={isLoading}
                    onChange={(e) => set("senderName", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Leave empty to use “{settings.companyName || "Company"} Hiring Team”.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="replyTo">Reply-To Email</Label>
                  <Input
                    id="replyTo"
                    type="email"
                    placeholder="hiring@yourcompany.com"
                    value={settings.replyToEmail}
                    disabled={isLoading}
                    onChange={(e) => set("replyToEmail", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">When candidates reply to an email, it goes to this address.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card>
              <CardHeader>
                <CardTitle>Email Templates</CardTitle>
                <CardDescription>Create and edit the templates you send to candidates</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" asChild>
                  <Link href="/email-templates">
                    Manage email templates
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <SaveButton />
        </TabsContent>

        {/* Security */}
        <TabsContent value="security" className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>Update the password you use to sign in</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 characters" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                </div>
                <Button onClick={handlePasswordChange} disabled={isChangingPassword}>
                  {isChangingPassword ? "Changing..." : "Change Password"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>Irreversible actions that affect your account</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Delete Account</p>
                    <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
                  </div>
                  <Button variant="destructive" onClick={() => toast({ title: "Contact admin", description: "Please contact your company administrator to delete this account.", variant: "destructive" })}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Account
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Team */}
        <TabsContent value="team" className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle>Team Members</CardTitle>
                <CardDescription>Invite teammates, change their roles, or remove access</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" asChild>
                  <Link href="/team">
                    Manage team
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
