'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { FileText } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { BlockTable, Empty, Loading, PageBody, PageHeader, Panel, Person } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { timeRange } from '@/lib/dates'
import { cn, parseJson } from '@/lib/utils'

interface Participant { name: string; avatar: string; rsvp: string }
interface AgendaItem { topic: string; minutes: number }
interface Attachment { name: string; size: string }
interface ActionItem { task: string; assignee: string; due: string; status: string }
interface Meeting {
  id: string
  title: string
  description?: string | null
  date: string
  duration: number
  location: string
  participants?: string | null
  agenda?: string | null
  notes?: string | null
  attachments?: string | null
  actionItems?: string | null
}

const RSVP_LABEL: Record<string, string> = { YES: 'Coming', MAYBE: 'Maybe', NO: 'Not coming', INVITED: 'Invited' }

/* ---------- Main view ---------- */
export function MeetingDetailView() {
  const { params, navigate } = useAppStore()
  const id = (params.id as string) || 'm-0'
  const { data, loading, error } = useFetch<{ item: Meeting }>(`/api/meetings/${id}`, [id])

  const [notes, setNotes] = React.useState('')
  const [actionItems, setActionItems] = React.useState<ActionItem[]>([])
  const [savingNotes, setSavingNotes] = React.useState(false)

  React.useEffect(() => {
    if (data?.item) {
      setNotes(data.item.notes || '')
      setActionItems(parseJson<ActionItem[]>(data.item.actionItems, []))
    }
  }, [data])

  async function toggleAction(idx: number) {
    const updated = actionItems.map((a, i) =>
      i === idx
        ? { ...a, status: a.status === 'DONE' ? 'OPEN' : 'DONE' }
        : a
    )
    setActionItems(updated)
    if (!id) return
    try {
      const res = await fetch(`/api/meetings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionItems: JSON.stringify(updated) }),
      })
      if (!res.ok) throw new Error('Failed to save')
      toast.success('Saved')
    } catch {
      setActionItems(actionItems)
      toast.error('Could not save. Please try again.')
    }
  }

  async function saveNotes() {
    if (!id) return
    setSavingNotes(true)
    try {
      const res = await fetch(`/api/meetings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      })
      if (!res.ok) throw new Error('Failed to save')
      toast.success('Notes saved')
    } catch {
      toast.error('Could not save the notes. Please try again.')
    } finally {
      setSavingNotes(false)
    }
  }

  if (loading) {
    return (
      <>
        <PageHeader title="Meeting" />
        <PageBody><Loading rows={4} /></PageBody>
      </>
    )
  }

  if (error || !data?.item) {
    return (
      <>
        <PageHeader title="Meeting" />
        <PageBody>
          <Empty title="This meeting could not be opened" description="It may have been deleted, or you are not in it." action={<Button onClick={() => navigate('meetings')}>All meetings</Button>} />
        </PageBody>
      </>
    )
  }

  const m = data.item
  const participants = parseJson<Participant[]>(m.participants, [])
  const agenda = parseJson<AgendaItem[]>(m.agenda, [])
  const attachments = parseJson<Attachment[]>(m.attachments, [])

  return (
    <>
      <PageHeader
        title={m.title}
        subtitle={`${format(new Date(m.date), 'EEEE d MMMM yyyy')}, ${timeRange(m.date, m.duration)}, ${m.location}`}
        actions={<Button variant="outline" onClick={() => navigate('meetings')}>All meetings</Button>}
      />
      <PageBody>
        <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
          <div className="flex min-w-0 flex-col gap-6">
            {m.description && <p className="body-l">{m.description}</p>}
            <Panel title="What to talk about">
              {agenda.length === 0 ? <p className="text-[17px]">No topics yet.</p> : (
                <BlockTable
                  columns={[{ label: 'Topic' }, { label: 'Time', width: '140px' }]}
                  rows={agenda.map((a, i) => ({ key: String(i), cells: [<span key="t" className="font-bold">{a.topic}</span>, `${a.minutes} minutes`] }))}
                />
              )}
            </Panel>
            <Panel title="Notes and next steps">
              <Label htmlFor="meeting-notes">Notes, everybody in the meeting can read them</Label>
              <Textarea id="meeting-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={6} />
              <Button className="w-fit" onClick={saveNotes} disabled={savingNotes}>{savingNotes ? 'Saving…' : 'Save notes'}</Button>
              {actionItems.length > 0 && (
                <ul className="flex flex-col divide-y-3 divide-foreground border-y-3 border-foreground">
                  {actionItems.map((a, i) => (
                    <li key={i} className="flex items-start gap-3 py-3">
                      <Checkbox id={`step-${i}`} className="mt-1" checked={a.status === 'DONE'} onCheckedChange={() => toggleAction(i)} />
                      <label htmlFor={`step-${i}`} className="flex min-w-0 flex-col">
                        <span className={cn('text-[17px] font-bold', a.status === 'DONE' && 'line-through')}>{a.task}</span>
                        <span className="text-[15px]">{a.assignee}, due {format(new Date(a.due), 'EEE d MMM')}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <Panel title="People">
              {participants.length === 0 && <p className="text-[17px]">Nobody is listed yet.</p>}
              {participants.map((p, i) => <Person key={i} name={p.name} avatar={p.avatar} detail={RSVP_LABEL[p.rsvp] || 'No answer yet'} />)}
            </Panel>
            {attachments.length > 0 && (
              <Panel title="Files">
                {attachments.map((a, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <FileText className="size-6 shrink-0" />
                    <span className="min-w-0 flex-1 text-[17px] font-bold break-words">{a.name}</span>
                    <span className="text-[15px]">{a.size}</span>
                  </div>
                ))}
              </Panel>
            )}
          </div>
        </div>
      </PageBody>
    </>
  )
}

export default MeetingDetailView
