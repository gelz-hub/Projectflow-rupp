'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { Bell, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Admin-only: nudges the supervisor who still has to decide on a proposal. */
export function ProposalReminderButton({ proposalId }: { proposalId: string }) {
  const [state, setState] = React.useState<'idle' | 'sending' | 'sent'>('idle')

  async function send(e: React.MouseEvent) {
    e.stopPropagation()
    setState('sending')
    try {
      const res = await fetch(`/api/proposals/${proposalId}/remind`, { method: 'POST' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      setState('sent')
      toast.success('Reminder sent to the supervisor')
    } catch (err) {
      setState('idle')
      toast.error('Reminder not sent', { description: err instanceof Error ? err.message : undefined })
    }
  }

  return (
    <Button size="sm" variant="outline" className="shrink-0" onClick={send} disabled={state !== 'idle'}>
      {state === 'sending' ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Bell className="h-3.5 w-3.5 mr-1" />}
      {state === 'sent' ? 'Reminder sent' : 'Send reminder'}
    </Button>
  )
}
