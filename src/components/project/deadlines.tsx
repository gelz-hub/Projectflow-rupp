'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useFetch } from '@/hooks/use-fetch'
import { BlockTable, Empty, Field, Loading, Panel, Status } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { dayFromNow, daysUntil, dueLabel } from '@/lib/dates'
import { MAX_DEADLINE_TITLE, type DeadlineItem } from '@/lib/project-deadlines'

/** From this many days before, a deadline shows how much time is left. */
const SOON_DAYS = 14

const shortDay = (date: string) => format(new Date(date), new Date(date).getFullYear() === new Date().getFullYear() ? 'EEE d MMM' : 'EEE d MMM yyyy')

function DeadlineStatus({ dueAt, done, finished, next }: { dueAt: string; done: boolean; finished: boolean; next: boolean }) {
  if (done) return <Status tone="good">Done</Status>
  if (finished) return <Status tone="draft">Not marked as done</Status>
  const days = daysUntil(dueAt)
  if (days < 0) return <Status tone="action">{dueLabel(dueAt)}</Status>
  return next || days <= SOON_DAYS ? <Status>{dueLabel(dueAt)}</Status> : <Status tone="draft">Later</Status>
}

async function call(url: string, method: string, body?: object) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error)
}
const failed = (title: string, err: unknown) => toast.error(title, { description: err instanceof Error ? err.message : undefined })

/** Add a deadline, or change or remove one. */
function DeadlineDialog({ url, item, onClose, onSaved }: { url: string; item: DeadlineItem | null; onClose: () => void; onSaved: () => void }) {
  // Due dates are midnight UTC of their day, so the first ten letters are the day.
  const savedDay = item?.dueAt.slice(0, 10) ?? ''
  const [title, setTitle] = React.useState(item?.title ?? '')
  const [due, setDue] = React.useState(savedDay)
  const [busy, setBusy] = React.useState(false)

  async function run(work: () => Promise<void>, done: string) {
    setBusy(true)
    try {
      await work()
      toast.success(done)
      onClose()
      onSaved()
    } catch (err) {
      failed('Could not save it', err)
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? 'Change deadline' : 'Add a deadline'}</DialogTitle>
          <DialogDescription>{item ? 'Students are told when the day changes.' : 'Students are told now, and get reminders before the day.'}</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void run(() => call(item ? `${url}/${item.id}` : url, item ? 'PATCH' : 'POST', { title, due }), item ? 'Deadline changed' : 'Deadline added')
          }}
        >
          <Field id="dl-title" label="What is due?">
            <Input id="dl-title" value={title} maxLength={MAX_DEADLINE_TITLE} placeholder="Prototype" onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field id="dl-due" label="Due on">
            <Input id="dl-due" type="date" min={savedDay && savedDay < dayFromNow(0) ? savedDay : dayFromNow(0)} value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
          <DialogFooter>
            {item && <Button type="button" variant="outline" disabled={busy} onClick={() => run(() => call(`${url}/${item.id}`, 'DELETE'), 'Deadline removed')}>Remove deadline</Button>}
            <Button type="submit" disabled={busy || !title.trim() || !due}>{busy ? 'Saving…' : item ? 'Save' : 'Add deadline'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Every deadline of a project, with the final one from the project itself.
 * With `manage`, the supervisor adds, changes and ticks them off.
 */
export function ProjectDeadlines({ project, manage = false, action }: { project: { id: string; deadline: string; status: string }; manage?: boolean; action?: React.ReactNode }) {
  const url = `/api/projects/${project.id}/deadlines`
  const { data, error, refetch } = useFetch<{ items: DeadlineItem[] }>(url, [url])
  const [editing, setEditing] = React.useState<DeadlineItem | 'new' | null>(null)
  const [busy, setBusy] = React.useState<string | null>(null)
  if (error && !data) return <Empty title="We could not load the deadlines" action={<Button onClick={refetch}>Try again</Button>} />
  if (!data) return <Loading />

  const finished = project.status === 'COMPLETED'
  const rows = [
    ...data.items.map((item) => ({ key: item.id, title: item.title, dueAt: item.dueAt, done: !!item.doneAt, item })),
    { key: 'project', title: 'Project deadline', dueAt: project.deadline, done: finished, item: null },
  ].sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt))
  const next = rows.find((r) => !r.done && daysUntil(r.dueAt) >= 0)

  async function tick(item: DeadlineItem) {
    setBusy(item.id)
    try {
      await call(`${url}/${item.id}`, 'PATCH', { done: !item.doneAt })
      refetch()
    } catch (err) {
      failed('Could not save it', err)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Panel title="Deadlines" action={manage && !finished ? <Button onClick={() => setEditing('new')}>Add a deadline</Button> : action}>
      <BlockTable
        columns={[{ label: 'What', width: '2fr' }, { label: 'Due' }, { label: 'Status', width: '1.3fr' }, ...(manage ? [{ label: '', width: '220px' }] : [])]}
        rows={rows.map((r) => ({
          key: r.key,
          cells: [
            <strong key="t">{r.title}</strong>,
            shortDay(r.dueAt),
            <DeadlineStatus key="s" dueAt={r.dueAt} done={r.done} finished={finished} next={r === next} />,
            ...(manage
              ? [r.item && (
                  <div key="a" className="flex flex-wrap gap-x-5">
                    <button type="button" className="link min-h-11" disabled={busy !== null} onClick={() => tick(r.item!)}>{r.done ? 'Not done yet' : 'Mark as done'}<span className="sr-only">: {r.title}</span></button>
                    <button type="button" className="link min-h-11" disabled={busy !== null} onClick={() => setEditing(r.item)}>Change<span className="sr-only"> {r.title}</span></button>
                  </div>
                )]
              : []),
          ],
        }))}
      />
      {manage && <p className="text-[15px]">You mark a deadline as done when you have seen the work. Change the project deadline with “Edit project” in the overview.</p>}
      {editing && <DeadlineDialog url={url} item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={refetch} />}
    </Panel>
  )
}
