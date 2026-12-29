'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { MeetingTimeDialog, RequestsPanel, useMeetingRequests } from '@/components/meetings/requests'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { PeoplePicker, type PickedPerson } from '@/components/people-picker'
import { BlockTabs, DateRow, Empty, Loading, PageBody, PageHeader, Panel } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { dayFromNow, daysUntil, timeRange } from '@/lib/dates'

interface Meeting {
  id: string
  title: string
  date: string
  duration: number
  location: string
}

/* ---------- Schedule dialog ---------- */
function ScheduleDialog({
  open,
  onOpenChange,
  onScheduled,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onScheduled?: () => void
}) {
  const [title, setTitle] = React.useState('')
  const [date, setDate] = React.useState('')
  const [time, setTime] = React.useState('')
  const [duration, setDuration] = React.useState('60')
  const [location, setLocation] = React.useState('')
  const [agenda, setAgenda] = React.useState('')
  const [people, setPeople] = React.useState<PickedPerson[]>([])
  const [saving, setSaving] = React.useState(false)

  function resetForm() {
    setTitle('')
    setDate('')
    setTime('')
    setDuration('60')
    setLocation('')
    setAgenda('')
    setPeople([])
  }

  async function handleSave() {
    if (!title.trim() || !date || !location.trim()) {
      toast.error('Fill in the title, date and place')
      return
    }
    if (people.length === 0) {
      toast.error('Choose who joins the meeting')
      return
    }
    // Combine date + time into an ISO string (default 09:00 if no time given)
    const isoDate = time ? new Date(`${date}T${time}:00`) : new Date(`${date}T09:00:00`)
    if (isNaN(isoDate.getTime())) {
      toast.error('Invalid date or time')
      return
    }
    if (+isoDate <= Date.now()) {
      toast.error('Choose a time in the future')
      return
    }
    // Build agenda items array from textarea lines (one topic per line, 10 min default)
    const agendaArr = agenda
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((topic) => ({ topic, minutes: 10 }))

    setSaving(true)
    try {
      const res = await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: null,
          date: isoDate.toISOString(),
          duration: Number(duration) || 60,
          location: location.trim(),
          participantIds: people.map((p) => p.id),
          agenda: JSON.stringify(agendaArr),
        }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error)
      toast.success('Meeting planned', { description: title.trim() })
      onOpenChange(false)
      resetForm()
      onScheduled?.()
    } catch (err) {
      toast.error('Could not plan the meeting', { description: (err instanceof Error && err.message) || 'Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Plan a meeting</DialogTitle>
          <DialogDescription>
            Choose who joins, a day, a time and a place.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="m-title">Title</Label>
            <Input
              id="m-title"
              placeholder="Weekly meeting"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="m-date">Date</Label>
              <Input id="m-date" type="date" min={dayFromNow(0)} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="m-time">Time</Label>
              <Input id="m-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="m-dur">Length in minutes</Label>
              <Input id="m-dur" type="number" min="5" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="m-loc">Place</Label>
              <Input
                id="m-loc"
                placeholder="Room 204"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>
          <PeoplePicker value={people} onChange={setPeople} />
          <div className="space-y-2">
            <Label htmlFor="m-agenda">What to talk about, one topic per line</Label>
            <Textarea
              id="m-agenda"
              placeholder="How big should the project be?"
              rows={3}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Plan meeting'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Main view ---------- */
export function MeetingsView() {
  const { user, navigate } = useAppStore()
  const student = user?.role === 'STUDENT'
  const [tab, setTab] = React.useState<'upcoming' | 'requests' | 'past'>('upcoming')
  const [asking, setAsking] = React.useState(false)
  const [scheduleOpen, setScheduleOpen] = React.useState(false)
  const { data, loading, refetch } = useFetch<{ items: Meeting[] }>('/api/meetings', [])
  const requests = useMeetingRequests()
  const open = requests.data?.items ?? []
  const supervisors = requests.data?.supervisors ?? []
  const reload = () => {
    refetch()
    requests.refetch()
  }

  // The API returns the earliest meeting first.
  const now = Date.now()
  const ended = (m: Meeting) => +new Date(m.date) + m.duration * 60_000 < now
  const items = data?.items ?? []
  const upcoming = items.filter((m) => !ended(m))
  const past = items.filter(ended).reverse()
  const shown = tab === 'past' ? past : upcoming
  const thisWeek = upcoming.filter((m) => daysUntil(m.date) < 7).length

  function ask() {
    if (supervisors.length > 0) setAsking(true)
    else toast.error('You have no supervisor yet', { description: 'Choose one in your proposal first. Then you can ask for a meeting.' })
  }
  const requestList = open.length > 0 && <RequestsPanel items={open} onChanged={reload} />

  return (
    <>
      <PageHeader
        title="Meetings"
        subtitle={!data ? undefined : student && supervisors.length === 1 ? `With ${supervisors[0].name}` : `${thisWeek} in the next 7 days`}
        actions={student ? (
          <>
            <Button variant="outline" onClick={() => setScheduleOpen(true)}>Plan with students</Button>
            <Button onClick={ask} disabled={!requests.data}>Ask for a meeting</Button>
          </>
        ) : <Button onClick={() => setScheduleOpen(true)}>Plan meeting</Button>}
      />
      <PageBody>
        <BlockTabs
          label="Which meetings"
          value={tab}
          onChange={setTab}
          options={[{ value: 'upcoming', label: 'Coming up', count: upcoming.length }, ...(user?.role === 'SUPERVISOR' ? [{ value: 'requests' as const, label: 'Requests', count: open.length }] : []), { value: 'past', label: 'Past', count: past.length }]}
        />
        {/* A request needs an answer, so the supervisor sees it above the meetings. */}
        {!student && tab !== 'past' && requestList}
        {tab === 'requests' ? (
          open.length === 0 && <Empty title="No requests" description="When a student asks for a meeting, it appears here." />
        ) : loading && !data ? <Loading /> : shown.length === 0 ? (
          <Empty
            title={tab === 'upcoming' ? 'No meetings coming up' : 'No past meetings'}
            description={tab === 'upcoming' ? student ? 'Ask your supervisor for one to talk about your project.' : 'Plan one to talk about your project.' : 'Meetings appear here when they are over.'}
            action={tab === 'upcoming' && !student && <Button onClick={() => setScheduleOpen(true)}>Plan meeting</Button>}
          />
        ) : (
          <Panel title={tab === 'upcoming' ? 'Coming up' : 'Past'}>
            {shown.map((m) => (
              <DateRow
                key={m.id}
                date={m.date}
                title={m.title}
                detail={`${format(new Date(m.date), tab === 'past' ? 'EEEE d MMMM yyyy,' : 'EEEE')} ${timeRange(m.date, m.duration)}, ${m.location}`}
                onClick={() => navigate('meeting-detail', { id: m.id })}
              />
            ))}
          </Panel>
        )}
        {student && tab === 'upcoming' && requestList}
      </PageBody>
      {asking && <MeetingTimeDialog supervisors={supervisors} onClose={() => setAsking(false)} onDone={requests.refetch} />}
      <ScheduleDialog open={scheduleOpen} onOpenChange={setScheduleOpen} onScheduled={refetch} />
    </>
  )
}

export default MeetingsView
