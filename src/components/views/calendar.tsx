'use client'

import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek,
} from 'date-fns'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { BlockTabs, DateRow, Empty, Loading, PageBody, PageHeader, Status } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { timeRange } from '@/lib/dates'
import { toast } from 'sonner'
import type { DeadlineItem } from '@/lib/project-deadlines'
import type { ProjectReports } from '@/lib/reports'
import { cn } from '@/lib/utils'

interface CalEvent {
  id: string; title: string; description: string | null; type: string
  start: string; end: string; location: string | null; color: string
  ownerId: string | null; visibility: string; createdBy: string | null
  isCompleted: boolean; recurrence: string | null; reminder: number | null
}

const TYPE_LABELS: Record<string, string> = {
  SUPERVISOR_MEETING: 'Supervisor meeting', PROJECT_DEADLINE: 'Project deadline',
  DEFENSE: 'Defense', SEMINAR: 'Seminar', WORKSHOP: 'Workshop',
  SUBMISSION_DEADLINE: 'Submission deadline', UNIVERSITY_EVENT: 'University event',
  ACADEMIC_HOLIDAY: 'Holiday', PERSONAL: 'Personal',
}
const EVENT_TYPES = Object.keys(TYPE_LABELS)

type Kind = 'deadline' | 'meeting' | 'event'

/** One line in the calendar, whether it is an event, a meeting or a project deadline. */
interface Entry { key: string; kind: Kind; title: string; date: Date; detail: string; done: boolean; open: () => void }

const KINDS: { kind: Kind; label: string; box: string }[] = [
  { kind: 'deadline', label: 'Deadline', box: 'bg-primary text-primary-foreground' },
  { kind: 'meeting', label: 'Meeting', box: 'bg-accent text-accent-foreground' },
  { kind: 'event', label: 'Event', box: 'bg-background text-foreground' },
]
const boxFor = (kind: Kind) => KINDS.find((k) => k.kind === kind)!.box

function kindOf(type: string): Kind {
  if (['PROJECT_DEADLINE', 'SUBMISSION_DEADLINE', 'DEFENSE'].includes(type)) return 'deadline'
  return type === 'SUPERVISOR_MEETING' ? 'meeting' : 'event'
}

function MonthGrid({ month, entries, onAdd }: { month: Date; entries: Entry[]; onAdd: (d: Date) => void }) {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  })
  return (
    <div className="hidden border-6 border-foreground md:block">
      <div className="grid grid-cols-7 border-b-6 border-foreground">
        {days.slice(0, 7).map((d) => <span key={d.toISOString()} className="px-3 py-2 text-[15px] font-bold">{format(d, 'EEE')}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-[3px] bg-foreground">
        {days.map((day) => {
          if (!isSameMonth(day, month)) return <div key={day.toISOString()} className="min-h-[128px] bg-background" />
          const list = entries.filter((e) => isSameDay(e.date, day))
          return (
            <div key={day.toISOString()} className="flex min-h-[128px] min-w-0 flex-col bg-background">
              <button
                onClick={() => onAdd(day)}
                aria-label={`Add an event on ${format(day, 'd MMMM')}`}
                className="flex items-baseline gap-2 px-2 pt-2 pb-1 text-left hover:bg-accent"
              >
                <span className="display-xs">{format(day, 'd')}</span>
                {isToday(day) && <span className="text-[15px] font-bold">Today</span>}
              </button>
              <div className="flex flex-1 flex-col">
                {list.slice(0, 3).map((e) => (
                  <button
                    key={e.key}
                    onClick={e.open}
                    title={e.title}
                    className={cn('w-full px-2 py-1 text-left text-[15px] leading-[1.25] font-semibold hover:underline', boxFor(e.kind), list.length === 1 && e.kind !== 'event' && 'flex-1', e.done && 'line-through')}
                  >
                    <span className="line-clamp-2 break-words">{e.title}</span>
                  </button>
                ))}
                {list.length > 3 && <span className="px-2 py-1 text-[15px] font-bold">{list.length - 3} more</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function EntryList({ entries, className }: { entries: Entry[]; className?: string }) {
  if (entries.length === 0) return <Empty className={className} title="Nothing this month" description="Deadlines, meetings and events appear here." />
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {entries.map((e) => <DateRow key={e.key} date={e.date} title={<span className={cn(e.done && 'line-through')}>{e.title}</span>} detail={e.detail} onClick={e.open} />)}
    </div>
  )
}

function EventDialog({ open, onOpenChange, event, userId, isAdmin, defaultDate, onSaved }: {
  open: boolean; onOpenChange: (o: boolean) => void
  event: CalEvent | null; userId: string | undefined; isAdmin: boolean; defaultDate: Date
  onSaved: () => void
}) {
  const { user } = useAppStore()
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [type, setType] = React.useState('PERSONAL')
  const [date, setDate] = React.useState('')
  const [time, setTime] = React.useState('09:00')
  const [duration, setDuration] = React.useState('60')
  const [location, setLocation] = React.useState('')
  const [visibility, setVisibility] = React.useState('PERSONAL')
  const [recurrence, setRecurrence] = React.useState('NONE')
  const [reminder, setReminder] = React.useState('15')

  React.useEffect(() => {
    if (event) {
      setTitle(event.title)
      setDescription(event.description || '')
      setType(event.type)
      const d = new Date(event.start)
      setDate(format(d, 'yyyy-MM-dd'))
      setTime(format(d, 'HH:mm'))
      setDuration(String(Math.round((new Date(event.end).getTime() - d.getTime()) / 60000)))
      setLocation(event.location || '')
      setVisibility(event.visibility)
      setRecurrence(event.recurrence || 'NONE')
      setReminder(String(event.reminder ?? 0))
    } else {
      setTitle(''); setDescription(''); setType('PERSONAL')
      setDate(format(defaultDate, 'yyyy-MM-dd'))
      setTime('09:00'); setDuration('60')
      setLocation('')
      setVisibility('PERSONAL')
      setRecurrence('NONE'); setReminder('15')
    }
  }, [event, defaultDate, isAdmin])

  const canEdit = event ? (event.visibility === 'PERSONAL' && event.ownerId === userId) || (event.visibility === 'GLOBAL' && isAdmin) || !event : true
  const isReadOnly = !!event && !canEdit

  const handleSave = async () => {
    if (!user) return
    const start = new Date(`${date}T${time}`)
    const end = new Date(start.getTime() + parseInt(duration) * 60000)
    const problem = !title.trim() ? 'Write a title' : isNaN(+start) ? 'Choose a date and a time' : !(+end > +start) ? 'Write how many minutes it takes' : ''
    if (problem) {
      toast.error(problem)
      return
    }
    const payload: Record<string, unknown> = {
      title, description, type, start: start.toISOString(), end: end.toISOString(),
      location, visibility, recurrence: recurrence !== 'NONE' ? recurrence : null,
      reminder: parseInt(reminder),
    }
    if (visibility === 'PERSONAL') payload.ownerId = user.id
    if (visibility === 'GLOBAL') payload.createdBy = user.id

    try {
      if (event) {
        payload.id = event.id
        const res = await fetch('/api/calendar', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!res.ok) throw new Error('Failed')
        toast.success('Event updated')
      } else {
        const res = await fetch('/api/calendar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        if (!res.ok) throw new Error('Failed')
        toast.success(visibility === 'GLOBAL' ? 'Event added for everybody' : 'Event added')
      }
      onOpenChange(false)
      onSaved()
    } catch {
      toast.error('Failed to save event')
    }
  }

  const handleDelete = async () => {
    if (!event) return
    try {
      const res = await fetch(`/api/calendar?id=${event.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      toast.success('Event deleted')
      onOpenChange(false)
      onSaved()
    } catch {
      toast.error('Failed to delete event')
    }
  }

  const handleComplete = async () => {
    if (!event) return
    try {
      const res = await fetch('/api/calendar', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: event.id, isCompleted: !event.isCompleted }) })
      if (!res.ok) throw new Error('Failed')
      toast.success(event.isCompleted ? 'Marked as incomplete' : 'Marked as complete')
      onOpenChange(false)
      onSaved()
    } catch {
      toast.error('Failed to update event')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{event ? (isReadOnly ? 'Event' : 'Change event') : 'Add event'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div>
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} disabled={isReadOnly} placeholder="Event title" className="mt-1" />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} disabled={isReadOnly} rows={2} placeholder="Optional description" className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={isReadOnly} className="mt-1" />
            </div>
            <div>
              <Label>Time</Label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} disabled={isReadOnly} className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Length in minutes</Label>
              <Input type="number" min="5" value={duration} onChange={(e) => setDuration(e.target.value)} disabled={isReadOnly} className="mt-1" />
            </div>
            <div>
              <Label>Location</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} disabled={isReadOnly} placeholder="Room or address" className="mt-1" />
            </div>
          </div>
          <div>
            <Label>Type</Label>
            <Select value={type} onValueChange={setType} disabled={isReadOnly}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {EVENT_TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABELS[t] || t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {isAdmin && (
            <div>
              <Label>Who sees it</Label>
              <Select value={visibility} onValueChange={setVisibility} disabled={isReadOnly || !!event}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERSONAL">Only me</SelectItem>
                  <SelectItem value="GLOBAL">Everybody at RUPP</SelectItem>
                </SelectContent>
              </Select>
              {visibility === 'GLOBAL' && (
                <p className="mt-1 text-[15px]">Everybody sees this event in their calendar.</p>
              )}
            </div>
          )}
          {!isReadOnly && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Repeat</Label>
                <Select value={recurrence} onValueChange={setRecurrence}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">No repeat</SelectItem>
                    <SelectItem value="DAILY">Daily</SelectItem>
                    <SelectItem value="WEEKLY">Weekly</SelectItem>
                    <SelectItem value="MONTHLY">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Reminder</Label>
                <Select value={reminder} onValueChange={setReminder}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">No reminder</SelectItem>
                    <SelectItem value="5">5 min before</SelectItem>
                    <SelectItem value="15">15 min before</SelectItem>
                    <SelectItem value="30">30 min before</SelectItem>
                    <SelectItem value="60">1 hour before</SelectItem>
                    <SelectItem value="1440">1 day before</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          {event && (
            <div className="flex flex-wrap gap-2 pt-2">
              <Status>{event.visibility === 'GLOBAL' ? 'Everybody sees this' : 'Only you see this'}</Status>
              {event.isCompleted && <Status tone="good">Done</Status>}
            </div>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-3">
          {!isReadOnly && <Button onClick={handleSave}>{event ? 'Save changes' : 'Add event'}</Button>}
          {event && canEdit && (
            <Button variant="outline" onClick={handleComplete}>
              {event.isCompleted ? 'Mark as not done' : 'Mark as done'}
            </Button>
          )}
          {event && canEdit && (
            <Button variant="outline" onClick={handleDelete}>
              Delete
            </Button>
          )}
          {isReadOnly && <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function CalendarView() {
  const { user, navigate } = useAppStore()
  const [view, setView] = React.useState<'month' | 'list'>('month')
  const [month, setMonth] = React.useState(() => startOfMonth(new Date()))
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [selectedEvent, setSelectedEvent] = React.useState<CalEvent | null>(null)
  const [selectedDate, setSelectedDate] = React.useState(() => new Date())

  const { data, loading, refetch } = useFetch<{ items: CalEvent[] }>(
    `/api/calendar?from=${month.toISOString()}&to=${endOfMonth(month).toISOString()}&facultyId=${user?.departmentId || ''}`,
    [month, user?.id]
  )
  const meetings = useFetch<{ items: { id: string; title: string; date: string; duration: number; location: string }[] }>('/api/meetings')
  const projects = useFetch<{ items: { id: string; title: string; deadline: string; status: string; deadlines: DeadlineItem[] }[] }>('/api/projects?mine=true')
  const reports = useFetch<{ projects: ProjectReports[] }>(user && user.role !== 'ADMIN' ? '/api/reports' : null)

  const openEvent = (e: CalEvent) => { setSelectedEvent(e); setDialogOpen(true) }
  const addEvent = (d: Date) => { setSelectedEvent(null); setSelectedDate(d); setDialogOpen(true) }

  const entries: Entry[] = [
    ...(data?.items ?? []).map((e) => ({
      key: e.id, kind: kindOf(e.type), title: e.title, date: new Date(e.start), done: e.isCompleted, open: () => openEvent(e),
      detail: [TYPE_LABELS[e.type] || e.type, format(new Date(e.start), 'HH:mm'), e.location].filter(Boolean).join(', '),
    })),
    ...(meetings.data?.items ?? []).map((m) => ({
      key: m.id, kind: 'meeting' as const, title: m.title, date: new Date(m.date), done: false,
      detail: `Meeting, ${timeRange(m.date, m.duration)}, ${m.location}`, open: () => navigate('meeting-detail', { id: m.id }),
    })),
    ...(projects.data?.items ?? []).map((p) => ({
      key: p.id, kind: 'deadline' as const, title: p.title, date: new Date(p.deadline), done: p.status === 'COMPLETED',
      detail: 'Project deadline', open: () => navigate('project-detail', { id: p.id }),
    })),
    ...(projects.data?.items ?? []).flatMap((p) => p.deadlines.map((d) => ({
      key: d.id, kind: 'deadline' as const, title: d.title, date: new Date(d.dueAt), done: !!d.doneAt || p.status === 'COMPLETED',
      detail: `Deadline for ${p.title}`, open: () => navigate('project-detail', { id: p.id, tab: 'deadlines' }),
    }))),
    // The report that is due next, for each project.
    ...(reports.data?.projects ?? []).flatMap((p) => {
      const state = p.students[0]?.state
      const due = user?.role === 'STUDENT' ? (state?.kind === 'open' ? state.dueAt : state?.kind === 'sent' ? state.nextDue : null) : p.finished ? null : p.dueAt
      return due ? [{ key: `report-${p.id}`, kind: 'deadline' as const, title: p.title, date: new Date(due), done: false, detail: 'Progress report', open: () => navigate('reports', { project: p.id }) }] : []
    }),
  ]
    .filter((e) => isSameMonth(e.date, month))
    .sort((a, b) => +a.date - +b.date)

  return (
    <>
      <PageHeader
        title={format(month, 'MMMM yyyy')}
        subtitle="Deadlines, meetings and events together"
        actions={
          <>
            <Button variant="outline" size="icon" aria-label="Month before" onClick={() => setMonth((m) => addMonths(m, -1))}><ChevronLeft className="size-6" /></Button>
            <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}><ChevronRight className="size-6" /></Button>
            <Button variant="outline" onClick={() => setMonth(startOfMonth(new Date()))}>Today</Button>
            <Button onClick={() => addEvent(isSameMonth(new Date(), month) ? new Date() : month)}>Add event</Button>
          </>
        }
      />
      <PageBody>
        <div className="hidden flex-wrap items-center gap-x-6 gap-y-3 md:flex">
          <BlockTabs label="Calendar layout" value={view} onChange={setView} options={[{ value: 'month', label: 'Month' }, { value: 'list', label: 'List' }]} />
          {view === 'month' && (
            <div className="flex flex-wrap items-center gap-5">
              {KINDS.map((k) => (
                <span key={k.kind} className="flex items-center gap-2 text-[15px] font-bold">
                  <span className={cn('size-5 border-3 border-foreground', k.box)} /> {k.label}
                </span>
              ))}
            </div>
          )}
        </div>
        {loading ? <Loading rows={5} /> : view === 'month' ? (
          <>
            <MonthGrid month={month} entries={entries} onAdd={addEvent} />
            <EntryList className="md:hidden" entries={entries} />
          </>
        ) : <EntryList entries={entries} />}
      </PageBody>

      <EventDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        event={selectedEvent}
        userId={user?.id}
        isAdmin={user?.role === 'ADMIN'}
        defaultDate={selectedDate}
        onSaved={refetch}
      />
    </>
  )
}
