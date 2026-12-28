'use client'

import * as React from 'react'
import { addDays, format } from 'date-fns'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Field, Panel, Status, initials } from '@/components/blocks'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { dayFromNow, shortWhen, timeRange } from '@/lib/dates'

export interface MeetingRequest {
  id: string
  title: string
  date: string
  duration: number
  location: string
  status: string
  createdAt: string
  yourTurn: boolean
  other: { name: string; avatar: string | null }
  answer: string | null
}
interface Supervisor { id: string; name: string }

const dayAndTime = (date: string) => format(new Date(date), 'EEEE d MMMM, HH:mm')

/** Open meeting requests. Admins have none. */
export function useMeetingRequests() {
  const role = useAppStore((s) => s.user?.role)
  const url = role === 'STUDENT' || role === 'SUPERVISOR' ? '/api/meetings/requests' : null
  return useFetch<{ items: MeetingRequest[]; supervisors: Supervisor[] }>(url, [url])
}

async function send(url: string, method: string, body?: object) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.error)
}

/* ---------- Ask, or suggest another time ---------- */

/** With a `request` it suggests another time for it, without one it asks for a new meeting. */
export function MeetingTimeDialog({ request, supervisors = [], onClose, onDone }: {
  request?: MeetingRequest
  supervisors?: Supervisor[]
  onClose: () => void
  onDone: () => void
}) {
  const start = request && +new Date(request.date) > Date.now() ? new Date(request.date) : addDays(new Date(), 1)
  const [supervisorId, setSupervisorId] = React.useState(supervisors[0]?.id ?? '')
  const [title, setTitle] = React.useState('')
  const [day, setDay] = React.useState(request ? format(start, 'yyyy-MM-dd') : '')
  const [time, setTime] = React.useState(request ? format(new Date(request.date), 'HH:mm') : '')
  const [duration, setDuration] = React.useState(String(request?.duration ?? 30))
  const [location, setLocation] = React.useState(request?.location ?? '')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState('')
  const mine = request && !request.yourTurn

  async function save() {
    const date = new Date(`${day}T${time}:00`)
    const problem = !request && !title.trim() ? 'Write what you want to talk about'
      : isNaN(date.getTime()) ? 'Choose a day and a time'
        : +date <= Date.now() ? 'Choose a time in the future'
          : !location.trim() ? 'Write where you meet' : ''
    setError(problem)
    if (problem) return
    setBusy(true)
    const when = { date: date.toISOString(), duration: Number(duration), location: location.trim() }
    try {
      if (request) await send(`/api/meetings/requests/${request.id}`, 'PATCH', { action: 'PROPOSE', ...when })
      else await send('/api/meetings/requests', 'POST', { supervisorId, title: title.trim(), ...when })
      toast.success(request ? 'New time sent' : 'Request sent', { description: 'You get a notification when there is an answer.' })
      onDone()
      onClose()
    } catch (err) {
      setError((err instanceof Error && err.message) || 'Could not send it. Please try again.')
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{!request ? 'Ask for a meeting' : mine ? 'Change your request' : 'Suggest another time'}</DialogTitle>
          <DialogDescription>
            {request ? `${request.other.name} has to accept the new time.` : 'Your supervisor accepts it or suggests another time.'}
          </DialogDescription>
        </DialogHeader>
        {!request && supervisors.length > 1 && (
          <Field id="mr-supervisor" label="Supervisor">
            <Select value={supervisorId} onValueChange={setSupervisorId}>
              <SelectTrigger id="mr-supervisor" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{supervisors.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        )}
        {!request && (
          <Field id="mr-title" label="What do you want to talk about?">
            <Input id="mr-title" maxLength={200} placeholder="Plan the first prototype" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field id="mr-day" label="Day"><Input id="mr-day" type="date" min={dayFromNow(0)} value={day} onChange={(e) => setDay(e.target.value)} /></Field>
          <Field id="mr-time" label="Time"><Input id="mr-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          <Field id="mr-length" label="Minutes"><Input id="mr-length" type="number" min={5} max={480} value={duration} onChange={(e) => setDuration(e.target.value)} /></Field>
          <Field id="mr-place" label="Place"><Input id="mr-place" maxLength={200} placeholder="Room 204, or online" value={location} onChange={(e) => setLocation(e.target.value)} /></Field>
        </div>
        {error && <p role="alert" className="text-[15px] font-bold">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={save} disabled={busy}>{busy ? 'Sending…' : request ? 'Send new time' : 'Send request'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DeclineDialog({ request, onClose, onDone }: { request: MeetingRequest; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  async function decline() {
    setBusy(true)
    try {
      await send(`/api/meetings/requests/${request.id}`, 'PATCH', { action: 'DECLINE', reason })
      toast.success('Answer sent')
      onClose()
    } catch (err) {
      toast.error('Could not send your answer', { description: err instanceof Error ? err.message : undefined })
      setBusy(false)
    }
    onDone()
  }
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Say no to this meeting</DialogTitle>
          <DialogDescription>{request.other.name} is told and can ask again for another day.</DialogDescription>
        </DialogHeader>
        <Field id="mr-reason" label="Message to the student (optional)">
          <Textarea id="mr-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={decline} disabled={busy}>{busy ? 'Sending…' : 'Say no'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- The list ---------- */

/** `onChanged` reloads the requests and the meetings, also when the other person was faster. */
export function RequestsPanel({ items, onChanged }: { items: MeetingRequest[]; onChanged: () => void }) {
  const student = useAppStore((s) => s.user?.role === 'STUDENT')
  const [moving, setMoving] = React.useState<MeetingRequest | null>(null)
  const [declining, setDeclining] = React.useState<MeetingRequest | null>(null)
  const [busy, setBusy] = React.useState(false)

  async function run(work: Promise<void>, done: string) {
    setBusy(true)
    try {
      await work
      toast.success(done)
    } catch (err) {
      toast.error('That did not work', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(false)
      onChanged()
    }
  }

  return (
    <Panel title={student ? 'Waiting for an answer' : 'Requests'}>
      <ul className="flex flex-col divide-y-3 divide-foreground">
        {items.map((r) => {
          const declined = r.status === 'DECLINED'
          const passed = +new Date(r.date) <= Date.now()
          const line = declined ? `${r.other.name} cannot meet on ${dayAndTime(r.date)}`
            : !r.yourTurn ? `You ${student ? `asked ${r.other.name} for` : `suggested to ${r.other.name}:`} ${dayAndTime(r.date)}`
              : `${r.other.name} ${student ? 'suggests' : 'asks for'} ${dayAndTime(r.date)}`
          return (
            <li key={r.id} className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 xl:flex-row xl:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {r.yourTurn && (
                  <Avatar>
                    <AvatarImage src={r.other.avatar || undefined} alt="" />
                    <AvatarFallback>{initials(r.other.name)}</AvatarFallback>
                  </Avatar>
                )}
                <div className="min-w-0">
                  <p className="text-[17px] font-bold break-words">{line}</p>
                  <p className="text-[17px] break-words">{r.title}</p>
                  <p className="text-[15px] break-words">
                    {declined ? r.answer && `They wrote: ${r.answer}` : `${timeRange(r.date, r.duration)}, ${r.location}. First asked ${shortWhen(r.createdAt)}.`}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {declined ? <Status tone="action">Not accepted</Status>
                  : passed ? <Status tone="action">This time has passed</Status>
                    : !r.yourTurn && <Status>No answer yet</Status>}
                {!declined && r.yourTurn && !passed && (
                  <Button disabled={busy} onClick={() => run(send(`/api/meetings/requests/${r.id}`, 'PATCH', { action: 'ACCEPT', date: r.date }), 'Meeting accepted')}>Accept</Button>
                )}
                {!declined && <Button variant="outline" disabled={busy} onClick={() => setMoving(r)}>{r.yourTurn ? 'Suggest another time' : 'Change'}</Button>}
                {!declined && (student ? (
                  <button type="button" className="link min-h-11" disabled={busy} onClick={() => run(send(`/api/meetings/requests/${r.id}`, 'DELETE'), 'Request taken back')}>Take back</button>
                ) : (
                  <button type="button" className="link min-h-11" disabled={busy} onClick={() => setDeclining(r)}>Say no</button>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      {moving && <MeetingTimeDialog request={moving} onClose={() => setMoving(null)} onDone={onChanged} />}
      {declining && <DeclineDialog request={declining} onClose={() => setDeclining(null)} onDone={onChanged} />}
    </Panel>
  )
}
