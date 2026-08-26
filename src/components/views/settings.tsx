'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { Sun, Moon, Monitor, KeyRound, Bell, UserCircle, Loader2 } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PreferencesSheet } from '@/components/views/notifications'

const THEME_OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
] as const

export function SettingsView() {
  const { user, navigate } = useAppStore()
  const { theme, setTheme } = useTheme()
  const [prefsOpen, setPrefsOpen] = React.useState(false)

  const [currentPassword, setCurrentPassword] = React.useState('')
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  function validate() {
    const e: Record<string, string> = {}
    if (!newPassword || newPassword.length < 6) e.newPassword = 'New password must be at least 6 characters'
    if (newPassword !== confirmPassword) e.confirmPassword = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleChangePassword() {
    if (!user?.id) return
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/users/${user.id}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: currentPassword || undefined, newPassword }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      toast.success('Password updated')
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setErrors({})
    } catch (err) {
      toast.error('Failed to update password', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <h1 className="saas-page-title">Settings</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Manage your appearance, notifications, and account security.
        </p>
      </motion.div>

      <div className="mt-8 space-y-6">
        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Sun className="h-4 w-4" /> Appearance</CardTitle>
            <CardDescription>Choose how RUPP ProjectFlow looks on this device.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={
                    'flex flex-col items-center gap-2 p-4 rounded-lg border transition-colors ' +
                    (theme === t.id ? 'border-primary bg-primary/5' : 'border-border/60 hover:bg-muted/40')
                  }
                >
                  <t.icon className="h-5 w-5" />
                  <span className="text-sm font-medium">{t.label}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4" /> Notifications</CardTitle>
            <CardDescription>Control which alerts you receive and how.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => setPrefsOpen(true)}>
              Manage notification preferences
            </Button>
          </CardContent>
        </Card>

        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><UserCircle className="h-4 w-4" /> Profile</CardTitle>
            <CardDescription>Edit your bio, avatar, and social links from your profile page.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => navigate('student-profile', { id: user?.id })}>
              Go to my profile
            </Button>
          </CardContent>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><KeyRound className="h-4 w-4" /> Security</CardTitle>
            <CardDescription>Change your account password.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="st-current">Current password</Label>
              <Input id="st-current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Leave blank if you have never set a password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st-new">New password</Label>
              <Input id="st-new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} aria-invalid={!!errors.newPassword} />
              {errors.newPassword && <p className="text-xs text-destructive">{errors.newPassword}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st-confirm">Confirm new password</Label>
              <Input id="st-confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} aria-invalid={!!errors.confirmPassword} />
              {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword}</p>}
            </div>
            <Button onClick={handleChangePassword} disabled={saving}>
              {saving ? <><Loader2 className="size-4 animate-spin" /> Updating…</> : 'Update password'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <PreferencesSheet open={prefsOpen} onOpenChange={setPrefsOpen} />
    </div>
  )
}
