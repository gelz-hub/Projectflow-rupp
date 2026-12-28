'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { PageBody, PageHeader, Panel } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PreferencesSheet } from '@/components/views/notifications'

export function SettingsView() {
  const { user, navigate } = useAppStore()
  const [prefsOpen, setPrefsOpen] = React.useState(false)

  const [currentPassword, setCurrentPassword] = React.useState('')
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  function validate() {
    const e: Record<string, string> = {}
    if (!newPassword || newPassword.length < 6) e.newPassword = 'Use at least 6 characters'
    if (newPassword !== confirmPassword) e.confirmPassword = 'The two passwords are different'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleChangePassword() {
    if (!user?.id) return
    if (!validate()) {
      toast.error('Check the marked fields')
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
      toast.success('Password changed')
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setErrors({})
    } catch (err) {
      toast.error('Could not change the password', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Your notifications, profile and password" />
      <PageBody>
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Panel title="Password">
            <div className="flex flex-col gap-2">
              <Label htmlFor="st-current">Password now</Label>
              <Input id="st-current" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              <p className="text-[15px]">Leave this empty if you never set a password.</p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="st-new">New password</Label>
              <Input id="st-new" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} aria-invalid={!!errors.newPassword} />
              {errors.newPassword && <p className="text-[15px] font-bold">{errors.newPassword}</p>}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="st-confirm">New password again</Label>
              <Input id="st-confirm" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} aria-invalid={!!errors.confirmPassword} />
              {errors.confirmPassword && <p className="text-[15px] font-bold">{errors.confirmPassword}</p>}
            </div>
            <Button className="w-fit" onClick={handleChangePassword} disabled={saving}>{saving ? 'Saving…' : 'Change password'}</Button>
          </Panel>
          <div className="flex flex-col gap-6">
            <Panel title="Notifications">
              <p className="text-[17px]">Choose what you hear about.</p>
              <Button variant="outline" className="w-fit" onClick={() => setPrefsOpen(true)}>Choose notifications</Button>
            </Panel>
            <Panel title="Profile">
              <p className="text-[17px]">Change your photo, your details and your links.</p>
              <Button variant="outline" className="w-fit" onClick={() => navigate('student-profile', { id: user?.id })}>Open my profile</Button>
            </Panel>
          </div>
        </div>
      </PageBody>
      <PreferencesSheet open={prefsOpen} onOpenChange={setPrefsOpen} />
    </>
  )
}
