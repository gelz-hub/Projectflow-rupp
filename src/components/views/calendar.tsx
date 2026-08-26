'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, Plus, Calendar as CalIcon, Clock, MapPin,
  Trash2, CheckCircle2, Globe, Lock,
} from 'lucide-react'
import {
  addDays, addMonths, addWeeks, eachDayOfInterval, endOfMonth, endOfWeek,
  format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek,
} from 'date-fns'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Calendar } from '@/components/ui/calendar'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CalEvent {
  id: string; title: string; description: string | null; type: string
  start: string; end: string; location: string | null; color: string
  ownerId: string | null; visibility: string; createdBy: string | null
  isCompleted: boolean; recurrence: string | null; reminder: number | null
}

const DOT_COLORS: Record<string, string> = {
  emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500',
  violet: 'bg-violet-500', cyan: 'bg-cyan-500', orange: 'bg-orange-500',
  pink: 'bg-pink-500', slate: 'bg-slate-500',
}

const CHIP_COLORS: Record<string, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  violet: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  cyan: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  orange: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  pink: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
  slate: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
}

const TYPE_LABELS: Record<string, string> = {
  SUPERVISOR_MEETING: 'Supervisor Meeting', PROJECT_DEADLINE: 'Project Deadline',
  DEFENSE: 'Defense', SEMINAR: 'Seminar', WORKSHOP: 'Workshop',
  SUBMISSION_DEADLINE: 'Submission Deadline', UNIVERSITY_EVENT: 'University Event',
  ACADEMIC_HOLIDAY: 'Holiday', PERSONAL: 'Personal',
}

const EVENT_TYPES = ['PERSONAL', 'SUPERVISOR_MEETING', 'PROJECT_DEADLINE', 'DEFENSE', 'SEMINAR', 'WORKSHOP', 'SUBMISSION_DEADLINE', 'UNIVERSITY_EVENT', 'ACADEMIC_HOLIDAY']
const EVENT_COLORS = ['emerald', 'amber', 'rose', 'violet', 'cyan', 'orange', 'pink', 'slate']

function MonthView({ date, events, onSelectDate, onEditEvent }: {
  date: Date; events: CalEvent[]; onSelectDate: (d: Date) => void
  onEditEvent: (e: CalEvent) => void
}) {
  const start = startOfWeek(startOfMonth(date), { weekStartsOn: 1 })
  const end = endOfWeek(endOfMonth(date), { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start, end })
  return (
    <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
        <div key={i} className="text-center text-[10px] sm:text-xs font-semibold text-muted-foreground py-1.5 sm:py-2">{d}</div>
      ))}
      {days.map((day) => {
        const dayEvents = events.filter((e) => isSameDay(new Date(e.start), day))
        const inMonth = isSameMonth(day, date)
        return (
          <button
            key={day.toISOString()}
            onClick={() => onSelectDate(day)}
            className={cn(
              'min-h-[52px] sm:min-h-[88px] lg:min-h-[104px] p-1 sm:p-1.5 rounded-md sm:rounded-lg border text-left align-top transition-colors hover:bg-muted/50 overflow-hidden',
              inMonth ? 'bg-card border-border' : 'bg-muted/20 border-transparent text-muted-foreground',
              isToday(day) && 'ring-2 ring-primary ring-offset-1 ring-offset-background'
            )}
          >
            <div className={cn('text-[10px] sm:text-xs font-medium mb-0.5 sm:mb-1', isToday(day) && 'text-primary')}>{format(day, 'd')}</div>
            {/* Mobile: show colored dots only; Desktop: show event chips */}
            <div className="hidden sm:block space-y-0.5">
              {dayEvents.slice(0, 3).map((e) => (
                <div
                  key={e.id}
                  onClick={(ev) => { ev.stopPropagation(); onEditEvent(e) }}
                  className={cn('text-[10px] px-1.5 py-0.5 rounded border truncate flex items-center gap-1', CHIP_COLORS[e.color] || CHIP_COLORS.slate)}
                >
                  {e.visibility === 'GLOBAL' && <Globe className="h-2.5 w-2.5 shrink-0" />}
                  {e.visibility === 'PERSONAL' && <Lock className="h-2.5 w-2.5 shrink-0" />}
                  {e.isCompleted && <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />}
                  <span className={cn('truncate', e.isCompleted && 'line-through opacity-60')}>{e.title}</span>
                </div>
              ))}
              {dayEvents.length > 3 && <div className="text-[10px] text-muted-foreground px-1">+{dayEvents.length - 3} more</div>}
            </div>
            {/* Mobile: colored dots */}
            <div className="flex sm:hidden flex-wrap gap-0.5 mt-0.5">
              {dayEvents.slice(0, 4).map((e) => (
                <span
                  key={e.id}
                  onClick={(ev) => { ev.stopPropagation(); onEditEvent(e) }}
                  className={cn('h-1.5 w-1.5 rounded-full shrink-0', DOT_COLORS[e.color] || DOT_COLORS.slate)}
                />
              ))}
              {dayEvents.length > 4 && <span className="text-[8px] text-muted-foreground leading-none">+{dayEvents.length - 4}</span>}
            </div>
          </button>
        )
      })}
    </div>
  )
}

function WeekView({ date, events, onEditEvent }: { date: Date; events: CalEvent[]; onEditEvent: (e: CalEvent) => void }) {
  const start = startOfWeek(date, { weekStartsOn: 1 })
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const hours = Array.from({ length: 14 }, (_, i) => i + 7)
  return (
    <div className="overflow-x-auto scrollbar-thin -mx-2 px-2">
      <div className="grid grid-cols-[40px_repeat(7,minmax(80px,1fr))] sm:grid-cols-[56px_repeat(7,1fr)] gap-0.5 sm:gap-1 min-w-[560px] sm:min-w-0">
        <div></div>
        {days.map((d) => (
          <div key={d.toISOString()} className="text-center py-2">
            <div className="text-[10px] sm:text-xs text-muted-foreground">{format(d, 'EEE')}</div>
            <div className={cn('text-sm sm:text-lg font-semibold', isToday(d) && 'text-primary')}>{format(d, 'd')}</div>
          </div>
        ))}
        {hours.map((h) => (
          <React.Fragment key={h}>
            <div className="text-[10px] sm:text-xs text-muted-foreground text-right pr-1 sm:pr-2 pt-1">{h}:00</div>
            {days.map((d) => {
              const slotStart = new Date(d); slotStart.setHours(h, 0, 0, 0)
              const slotEnd = new Date(d); slotEnd.setHours(h + 1, 0, 0, 0)
              const slotEvents = events.filter((e) => new Date(e.start) < slotEnd && new Date(e.end) > slotStart)
              return (
                <div key={`${d.toISOString()}-${h}`} className="min-h-[40px] sm:min-h-[48px] border border-border/50 rounded p-0.5">
                  {slotEvents.map((e) => (
                    <div
                      key={e.id}
                      onClick={() => onEditEvent(e)}
                      className={cn('text-[9px] sm:text-[10px] px-1 py-0.5 rounded truncate mb-0.5 cursor-pointer', CHIP_COLORS[e.color] || CHIP_COLORS.slate)}
                    >
                      {e.visibility === 'GLOBAL' && <Globe className="h-2 w-2 inline mr-0.5" />}
                      <span className="hidden sm:inline">{e.title}</span>
                      <span className="sm:hidden">•</span>
                    </div>
                  ))}
                </div>
              )
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}

function DayView({ date, events, onEditEvent }: { date: Date; events: CalEvent[]; onEditEvent: (e: CalEvent) => void }) {
  const hours = Array.from({ length: 14 }, (_, i) => i + 7)
  const dayEvents = events.filter((e) => isSameDay(new Date(e.start), date))
  return (
    <div className="max-w-2xl">
      <div className="text-center mb-4">
        <div className="text-sm text-muted-foreground">{format(date, 'EEEE')}</div>
        <div className="text-3xl font-bold">{format(date, 'MMM d, yyyy')}</div>
      </div>
      <div className="space-y-1">
        {hours.map((h) => {
          const slotStart = new Date(date); slotStart.setHours(h, 0, 0, 0)
          const slotEnd = new Date(date); slotEnd.setHours(h + 1, 0, 0, 0)
          const slotEvents = dayEvents.filter((e) => new Date(e.start) < slotEnd && new Date(e.end) > slotStart)
          return (
            <div key={h} className="flex gap-3 min-h-[56px]">
              <div className="text-xs text-muted-foreground w-16 pt-1">{h}:00</div>
              <div className="flex-1 border-t border-border/50 pt-1 space-y-1">
                {slotEvents.map((e) => (
                  <div key={e.id} onClick={() => onEditEvent(e)} className={cn('rounded-lg border p-2 cursor-pointer', CHIP_COLORS[e.color] || CHIP_COLORS.slate)}>
                    <div className="font-medium text-sm flex items-center gap-1">
                      {e.visibility === 'GLOBAL' && <Globe className="h-3 w-3" />}
                      {e.visibility === 'PERSONAL' && <Lock className="h-3 w-3" />}
                      {e.isCompleted && <CheckCircle2 className="h-3 w-3" />}
                      <span className={cn(e.isCompleted && 'line-through opacity-60')}>{e.title}</span>
                    </div>
                    <div className="text-xs opacity-80">{format(new Date(e.start), 'h:mm a')} · {e.location}</div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function AgendaView({ events, onEditEvent }: { events: CalEvent[]; onEditEvent: (e: CalEvent) => void }) {
  const sorted = [...events].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
  const groups: Record<string, CalEvent[]> = {}
  sorted.forEach((e) => {
    const k = format(new Date(e.start), 'yyyy-MM-dd')
    ;(groups[k] = groups[k] || []).push(e)
  })
  return (
    <div className="space-y-6">
      {Object.entries(groups).map(([date, evs]) => (
        <div key={date}>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 sticky top-0 bg-background py-1">
            {format(new Date(date), 'EEEE, MMM d')}
          </div>
          <div className="space-y-2">
            {evs.map((e) => (
              <Card key={e.id} className="hover:shadow-sm transition-shadow cursor-pointer" onClick={() => onEditEvent(e)}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className={cn('h-10 w-1 rounded-full shrink-0', DOT_COLORS[e.color] || DOT_COLORS.slate)} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm flex items-center gap-1.5">
                      {e.visibility === 'GLOBAL' && <Globe className="h-3 w-3 text-muted-foreground" />}
                      {e.visibility === 'PERSONAL' && <Lock className="h-3 w-3 text-muted-foreground" />}
                      {e.isCompleted && <CheckCircle2 className="h-3 w-3 text-success" />}
                      <span className={cn(e.isCompleted && 'line-through opacity-60')}>{e.title}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {format(new Date(e.start), 'h:mm a')}</span>
                      {e.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {e.location}</span>}
                      <Badge variant="outline" className="text-[10px] py-0 h-4">{TYPE_LABELS[e.type] || e.type}</Badge>
                      {e.visibility === 'GLOBAL' && <Badge className="bg-violet/15 text-violet-700 text-[10px] py-0 h-4">University</Badge>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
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
  const [color, setColor] = React.useState('emerald')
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
      setColor(event.color)
      setVisibility(event.visibility)
      setRecurrence(event.recurrence || 'NONE')
      setReminder(event.reminder ? String(event.reminder) : '15')
    } else {
      setTitle(''); setDescription(''); setType('PERSONAL')
      setDate(format(defaultDate, 'yyyy-MM-dd'))
      setTime('09:00'); setDuration('60')
      setLocation(''); setColor('emerald')
      setVisibility(isAdmin ? 'PERSONAL' : 'PERSONAL')
      setRecurrence('NONE'); setReminder('15')
    }
  }, [event, defaultDate, isAdmin])

  const canEdit = event ? (event.visibility === 'PERSONAL' && event.ownerId === userId) || (event.visibility === 'GLOBAL' && isAdmin) || !event : true
  const isReadOnly = !!event && !canEdit

  const handleSave = async () => {
    if (!title.trim() || !user) return
    const start = new Date(`${date}T${time}`)
    const end = new Date(start.getTime() + parseInt(duration) * 60000)
    const payload: Record<string, unknown> = {
      title, description, type, start: start.toISOString(), end: end.toISOString(),
      location, color, visibility, recurrence: recurrence !== 'NONE' ? recurrence : null,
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
        toast.success(visibility === 'GLOBAL' ? 'Global event created — visible to all users' : 'Event created')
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
          <DialogTitle>{event ? (isReadOnly ? 'Event Details' : 'Edit Event') : 'Create Event'}</DialogTitle>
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
              <Label>Duration (min)</Label>
              <Input type="number" min="5" value={duration} onChange={(e) => setDuration(e.target.value)} disabled={isReadOnly} className="mt-1" />
            </div>
            <div>
              <Label>Location</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} disabled={isReadOnly} placeholder="Room or address" className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Type</Label>
              <Select value={type} onValueChange={setType} disabled={isReadOnly}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((t) => <SelectItem key={t} value={t}>{TYPE_LABELS[t] || t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Color</Label>
              <Select value={color} onValueChange={setColor} disabled={isReadOnly}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVENT_COLORS.map((c) => <SelectItem key={c} value={c}><span className={cn('inline-block h-3 w-3 rounded-full mr-2', DOT_COLORS[c])} />{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {isAdmin && (
            <div>
              <Label>Visibility</Label>
              <Select value={visibility} onValueChange={setVisibility} disabled={isReadOnly || !!event}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERSONAL">Personal (only me)</SelectItem>
                  <SelectItem value="GLOBAL">Global (all RUPP users)</SelectItem>
                </SelectContent>
              </Select>
              {visibility === 'GLOBAL' && (
                <p className="text-[11px] text-violet-600 mt-1">Global events appear on every user's calendar.</p>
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
          {/* Event info for read-only events */}
          {event && (
            <div className="flex flex-wrap gap-2 pt-2">
              {event.visibility === 'GLOBAL' && <Badge className="bg-violet/15 text-violet-700"><Globe className="h-3 w-3 mr-1" /> University Event</Badge>}
              {event.visibility === 'PERSONAL' && event.ownerId === userId && <Badge variant="outline"><Lock className="h-3 w-3 mr-1" /> Your event</Badge>}
              <Badge variant="outline">{TYPE_LABELS[event.type] || event.type}</Badge>
              {event.isCompleted && <Badge className="bg-success/15 text-success"><CheckCircle2 className="h-3 w-3 mr-1" /> Completed</Badge>}
            </div>
          )}
        </div>
        <div className="flex gap-2 mt-2">
          {!isReadOnly && <Button onClick={handleSave} className="flex-1 bg-primary text-primary-foreground">{event ? 'Save changes' : 'Create event'}</Button>}
          {event && canEdit && (
            <Button variant="outline" onClick={handleComplete} className={cn(event.isCompleted && 'text-success')}>
              <CheckCircle2 className="h-4 w-4" />
            </Button>
          )}
          {event && canEdit && (
            <Button variant="outline" onClick={handleDelete} className="text-destructive">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          {isReadOnly && <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">Close</Button>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function CalendarView() {
  const { user } = useAppStore()
  const [view, setView] = React.useState<'month' | 'week' | 'day' | 'agenda'>('month')
  const [date, setDate] = React.useState(new Date())
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [selectedEvent, setSelectedEvent] = React.useState<CalEvent | null>(null)
  const [selectedDate, setSelectedDate] = React.useState(new Date())

  const rangeStart = startOfMonth(date)
  const rangeEnd = endOfMonth(date)
  const isAdmin = user?.role === 'ADMIN'

  const { data, loading, refetch } = useFetch<{ items: CalEvent[] }>(
    `/api/calendar?from=${rangeStart.toISOString()}&to=${rangeEnd.toISOString()}&userId=${user?.id || ''}&facultyId=${user?.departmentId || ''}`,
    [date, user?.id]
  )
  const events = data?.items ?? []

  const navigate = (delta: number) => {
    if (view === 'month') setDate((d) => addMonths(d, delta))
    else if (view === 'week') setDate((d) => addWeeks(d, delta))
    else setDate((d) => addDays(d, delta))
  }

  const openNewEvent = (d?: Date) => {
    setSelectedEvent(null)
    setSelectedDate(d || date)
    setDialogOpen(true)
  }

  const openEditEvent = (e: CalEvent) => {
    setSelectedEvent(e)
    setDialogOpen(true)
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <CalIcon className="h-3.5 w-3.5 text-primary" /><span>Calendar</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">My Calendar</h1>
            <p className="mt-1 sm:mt-2 text-sm sm:text-base text-muted-foreground">Your personal events + university-wide events in one view.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            {isAdmin && (
              <Button variant="outline" size="sm" onClick={() => openNewEvent()}>
                <Globe className="h-3.5 w-3.5 mr-1" /> <span className="hidden sm:inline">Global</span> <span className="sm:hidden">Global</span>
              </Button>
            )}
            <Button size="sm" onClick={() => openNewEvent()} className="shrink-0">
              <Plus className="h-3.5 w-3.5 mr-1" /> <span className="hidden sm:inline">New event</span> <span className="sm:hidden">New</span>
            </Button>
          </div>
        </div>
      </motion.div>

      <div className="mt-4 sm:mt-6 grid lg:grid-cols-4 gap-4 lg:gap-6">
        {/* Main calendar */}
        <div className="lg:col-span-3 order-2 lg:order-1">
          <Card>
            <CardContent className="p-3 sm:p-5">
              {/* Navigation row — wraps on mobile */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => navigate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => navigate(1)}><ChevronRight className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDate(new Date())} className="shrink-0 text-xs sm:text-sm">Today</Button>
                  <h2 className="text-sm sm:text-lg font-semibold ml-1 sm:ml-2 truncate">
                    {view === 'day' ? format(date, 'MMM d, yyyy') : format(date, 'MMMM yyyy')}
                  </h2>
                </div>
                <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}>
                  <TabsList className="flex">
                    <TabsTrigger value="month" className="text-xs sm:text-sm px-2 sm:px-3">Month</TabsTrigger>
                    <TabsTrigger value="week" className="text-xs sm:text-sm px-2 sm:px-3">Week</TabsTrigger>
                    <TabsTrigger value="day" className="text-xs sm:text-sm px-2 sm:px-3">Day</TabsTrigger>
                    <TabsTrigger value="agenda" className="text-xs sm:text-sm px-2 sm:px-3">Agenda</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {loading ? (
                <div className="h-96 animate-shimmer rounded-lg" />
              ) : (
                <motion.div key={view + date.toISOString()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                  {view === 'month' && <MonthView date={date} events={events} onSelectDate={(d) => openNewEvent(d)} onEditEvent={openEditEvent} />}
                  {view === 'week' && <WeekView date={date} events={events} onEditEvent={openEditEvent} />}
                  {view === 'day' && <DayView date={date} events={events} onEditEvent={openEditEvent} />}
                  {view === 'agenda' && <AgendaView events={events} onEditEvent={openEditEvent} />}
                </motion.div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar — below calendar on mobile, beside on desktop */}
        <div className="space-y-4 order-1 lg:order-2">
          <Card className="hidden sm:block">
            <CardContent className="p-4 flex justify-center">
              <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} className="p-0" />
            </CardContent>
          </Card>

          {/* Legend */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Legend</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <Globe className="h-3 w-3 text-violet-500" />
                <span>University event (global)</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Lock className="h-3 w-3 text-muted-foreground" />
                <span>Personal event (private)</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <CheckCircle2 className="h-3 w-3 text-success" />
                <span>Completed</span>
              </div>
              <div className="border-t pt-2 mt-2 space-y-1.5">
                {EVENT_COLORS.map((c) => (
                  <div key={c} className="flex items-center gap-2 text-xs">
                    <span className={cn('h-2.5 w-2.5 rounded-full', DOT_COLORS[c])} />
                    <span className="capitalize">{c}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Upcoming */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Upcoming</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {events.filter((e) => new Date(e.start) >= new Date()).slice(0, 5).map((e) => (
                <button key={e.id} onClick={() => openEditEvent(e)} className="w-full text-left p-2 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 rounded-full shrink-0', DOT_COLORS[e.color])} />
                    <span className="text-xs font-medium truncate flex-1">{e.title}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 pl-4">
                    {format(new Date(e.start), 'MMM d, h:mm a')}
                  </div>
                </button>
              ))}
              {events.filter((e) => new Date(e.start) >= new Date()).length === 0 && (
                <p className="text-xs text-muted-foreground">No upcoming events.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <EventDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        event={selectedEvent}
        userId={user?.id}
        isAdmin={isAdmin}
        defaultDate={selectedDate}
        onSaved={refetch}
      />
    </div>
  )
}
