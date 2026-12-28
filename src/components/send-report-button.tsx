'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

/** Tells the supervisor that this week's report is ready to read. */
export function SendReportButton({
  project,
  onSent,
  ...props
}: { project: { id: string; title: string }; onSent?: () => void } & Pick<React.ComponentProps<typeof Button>, 'variant' | 'size'>) {
  const [sending, setSending] = React.useState(false)

  async function send() {
    setSending(true)
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'WEEKLY_REPORT',
          title: `Weekly report, ${project.title}`,
          projectId: project.id,
          projectName: project.title,
          priority: 'NORMAL',
        }),
      })
      if (!res.ok) throw new Error()
      toast.success('Weekly report sent', { description: 'You get a notification when your supervisor answers.' })
      onSent?.()
    } catch {
      toast.error('Could not send the report. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return <Button {...props} onClick={send} disabled={sending}>{sending ? 'Sending…' : 'Send weekly report'}</Button>
}
