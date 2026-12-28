'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { TeamSetupFields, teamPayload, type TeamDraft } from '@/components/project/team-setup-fields'
import { teamSetupProblem, type TeamSetup } from '@/lib/scoring'

export function TeamDialog({
  projectId, initial, open, onOpenChange, onSaved,
}: {
  projectId: string
  initial: TeamDraft
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [draft, setDraft] = React.useState(initial)
  const [saving, setSaving] = React.useState(false)

  async function save() {
    const payload = teamPayload(draft)
    const problem = teamSetupProblem(payload as Partial<TeamSetup>)
    if (problem) {
      toast.error(problem)
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/projects/${projectId}/team`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || 'Request failed')
      toast.success('Team saved')
      onOpenChange(false)
      onSaved()
    } catch (err) {
      toast.error("Couldn't save the team", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Team and scoring</DialogTitle>
          <DialogDescription>Only you, the supervisor, can change this.</DialogDescription>
        </DialogHeader>
        <TeamSetupFields value={draft} onChange={setDraft} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />} Save team
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
