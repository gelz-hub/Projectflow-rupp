'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Empty, Field, Loading, PageBody, PageHeader, Panel, Person, Status } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { shortWhen } from '@/lib/dates'
import { REPORT_TYPES } from '@/lib/reports'

export interface Submission {
  id: string
  type: string
  title: string
  studentId: string
  studentName: string
  studentAvatar: string | null
  projectId: string | null
  projectName: string | null
  priority: string
  status: string
  feedback: string | null
  submittedAt: string
}

export const SUBMISSION_TYPES: Record<string, string> = {
  PROGRESS_REPORT: 'Progress report',
  WEEKLY_REPORT: 'Progress report',
  PROJECT_PROPOSAL: 'Project proposal',
  DEFENSE_REQUEST: 'Defense request',
  FINAL_REPORT: 'Final report',
}

function QueueItem({ item, onDecided }: { item: Submission; onDecided: () => void }) {
  const { navigate } = useAppStore()
  const [asking, setAsking] = React.useState(false)
  const [feedback, setFeedback] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  async function decide(action: 'APPROVE' | 'REJECT') {
    setBusy(true)
    try {
      const res = await fetch('/api/submissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, action, feedback: feedback.trim() || undefined }),
      })
      if (!res.ok) throw new Error()
      toast.success(action === 'APPROVE' ? 'Approved' : 'Sent back for changes', { description: `${item.studentName} gets a notification.` })
      onDecided()
    } catch {
      toast.error('That did not work. Please try again.')
      setBusy(false)
    }
  }

  return (
    <Panel
      title={item.title}
      action={item.priority === 'NORMAL' ? undefined : <Status tone="action">{item.priority === 'URGENT' ? 'Urgent' : 'Important'}</Status>}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Person
          name={item.studentName}
          avatar={item.studentAvatar}
          detail={`${SUBMISSION_TYPES[item.type] ?? 'Report'}, sent ${shortWhen(item.submittedAt)}`}
          onClick={() => navigate('student-profile', { id: item.studentId })}
        />
        {!asking && (
          <div className="flex flex-wrap items-center gap-3">
            {item.projectId && <button className="link mr-2 min-h-11" onClick={() => navigate('project-detail', { id: item.projectId! })}>Open project</button>}
            {REPORT_TYPES.includes(item.type) ? (
              <Button onClick={() => navigate('reports')}>Read reports</Button>
            ) : (
              <>
                <Button variant="outline" disabled={busy} onClick={() => setAsking(true)}>Ask for changes</Button>
                <Button variant="green" disabled={busy} onClick={() => decide('APPROVE')}>Approve</Button>
              </>
            )}
          </div>
        )}
      </div>
      {asking && (
        <>
          <Field id={`fb-${item.id}`} label="What should change?">
            <Textarea id={`fb-${item.id}`} rows={3} autoFocus value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button disabled={busy || !feedback.trim()} onClick={() => decide('REJECT')}>{busy ? 'Sending…' : 'Send to student'}</Button>
            <Button variant="outline" disabled={busy} onClick={() => setAsking(false)}>Cancel</Button>
          </div>
        </>
      )}
    </Panel>
  )
}

export function ReviewQueueView() {
  const { user, navigate } = useAppStore()
  const { data, error, refetch } = useFetch<{ items: Submission[] }>(user ? '/api/submissions?status=PENDING' : null, [user?.id])
  // The report that has waited longest comes first.
  const items = [...(data?.items ?? [])].sort((a, b) => +new Date(a.submittedAt) - +new Date(b.submittedAt))

  return (
    <>
      <PageHeader
        title="Review Queue"
        subtitle={data ? (items.length === 0 ? 'Nothing is waiting for you' : `${items.length} waiting for you, the oldest first`) : undefined}
        actions={<Button variant="outline" onClick={() => navigate('proposals')}>Proposal reviews</Button>}
      />
      <PageBody>
        {error ? (
          <Empty title="We could not load the reports" action={<Button onClick={refetch}>Try again</Button>} />
        ) : !data ? (
          <Loading />
        ) : items.length === 0 ? (
          <Empty title="You have answered everything" description="Reports and requests from your students appear here." />
        ) : (
          items.map((item) => <QueueItem key={item.id} item={item} onDecided={refetch} />)
        )}
      </PageBody>
    </>
  )
}
