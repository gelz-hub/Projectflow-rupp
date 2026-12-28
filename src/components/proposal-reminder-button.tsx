'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

/**
 * Asks the supervisor to decide on a waiting proposal, for its student and for
 * admins. `availableAt` is when the student may send the next one.
 */
export function ProposalReminderButton({ proposalId, availableAt, size = 'sm', onSent }: {
  proposalId: string
  availableAt?: string | null
  size?: 'sm' | 'default'
  onSent?: () => void
}) {
  const [state, setState] = React.useState<'idle' | 'sending' | 'sent'>('idle')
  const early = !!availableAt && +new Date(availableAt) > Date.now()

  async function send(e: React.MouseEvent) {
    e.stopPropagation()
    setState('sending')
    try {
      const res = await fetch(`/api/proposals/${proposalId}/remind`, { method: 'POST' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      setState('sent')
      toast.success('Reminder sent to the supervisor')
      onSent?.()
    } catch (err) {
      setState('idle')
      toast.error('Reminder not sent', { description: err instanceof Error ? err.message : undefined })
    }
  }

  return (
    <Button size={size} variant="outline" className="shrink-0" onClick={send} disabled={state !== 'idle' || early}>
      {state === 'sent' ? 'Reminder sent' : state === 'sending' ? 'Sending…' : 'Send a reminder'}
    </Button>
  )
}
