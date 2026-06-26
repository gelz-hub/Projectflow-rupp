'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, Plus, Calendar as CalIcon, Download, Clock, MapPin, Video,
} from 'lucide-react'
import {
  addDays, addMonths, addWeeks, eachDayOfInterval, endOfDay, endOfMonth, endOfWeek,
  format, isSameDay, isSameMonth, isToday, startOfDay, startOfMonth, startOfWeek, subMonths,
} from 'date-fns'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Calendar } from '@/components/ui/calendar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CalEvent {
  id: string; title: string; description: string; type: string
  start: string; end: string; location: string; color: string
}

const TYPE_COLORS: Record<string, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  violet: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
  cyan: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  orange: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  pink: 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/30',
  slate: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
}

const DOT_COLORS: Record<string, string> = {
  emerald: 'bg-emerald-500', amber: 'bg-amber-500', rose: 'bg-rose-500',
  violet: 'bg-violet-500', cyan: 'bg-cyan-500', orange: 'bg-orange-500',
  pink: 'bg-pink-500', slate: 'bg-slate-500',
}

const TYPE_LABELS: Record<string, string> = {
  SUPERVISOR_MEETING: 'Supervisor Meeting',
  PROJECT_DEADLINE: 'Project Deadline',
  DEFENSE: 'Defense',
  SEMINAR: 'Seminar',
  WORKSHOP: 'Workshop',
  SUBMISSION_DEADLINE: 'Submission Deadline',
  UNIVERSITY_EVENT: 'University Event',
  ACADEMIC_HOLIDAY: 'Academic Holiday',
}

function MonthView({ date, events, onSelectDate }: { date: Date; events: CalEvent[]; onSelectDate: (d: Date) => void }) {
  const start = startOfWeek(startOfMonth(date), { weekStartsOn: 1 })
  const end = endOfWeek(endOfMonth(date), { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start, end })
  return (
    <div className="grid grid-cols-7 gap-1">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
        <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2">{d}</div>
      ))}
      {days.map((day) => {
        const dayEvents = events.filter((e) => isSameDay(new Date(e.start), day))
        const inMonth = isSameMonth(day, date)
        return (
          <button
            key={day.toISOString()}
            onClick={() => onSelectDate(day)}
            className={cn(
              'min-h-[88px] sm:min-h-[104px] p-1.5 rounded-lg border text-left align-top transition-colors hover:bg-muted/50',
              inMonth ? 'bg-card border-border' : 'bg-muted/20 border-transparent text-muted-foreground',
              isToday(day) && 'ring-2 ring-primary ring-offset-1 ring-offset-background'
            )}
          >
            <div className={cn('text-xs font-medium mb-1', isToday(day) && 'text-primary')}>{format(day, 'd')}</div>
            <div className="space-y-0.5">
              {dayEvents.slice(0, 3).map((e) => (
                <div key={e.id} className={cn('text-[10px] px-1.5 py-0.5 rounded border truncate', TYPE_COLORS[e.color] || TYPE_COLORS.slate)}>
                  {e.title}
                </div>
              ))}
              {dayEvents.length > 3 && <div className="text-[10px] text-muted-foreground px-1">+{dayEvents.length - 3} more</div>}
            </div>
          </button>
        )
      })}
    </div>
  )
}

function WeekView({ date, events }: { date: Date; events: CalEvent[] }) {
  const start = startOfWeek(date, { weekStartsOn: 1 })
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const hours = Array.from({ length: 14 }, (_, i) => i + 7) // 7am - 8pm

  return (
    <div className="overflow-x-auto scrollbar-thin">
      <div className="grid grid-cols-[60px_repeat(7,1fr)] gap-1 min-w-[700px]">
        <div></div>
        {days.map((d) => (
          <div key={d.toISOString()} className="text-center py-2">
            <div className="text-xs text-muted-foreground">{format(d, 'EEE')}</div>
            <div className={cn('text-lg font-semibold', isToday(d) && 'text-primary')}>{format(d, 'd')}</div>
          </div>
        ))}
        {hours.map((h) => (
          <React.Fragment key={h}>
            <div className="text-xs text-muted-foreground text-right pr-2 pt-1">{h}:00</div>
            {days.map((d) => {
              const slotStart = new Date(d); slotStart.setHours(h, 0, 0, 0)
              const slotEnd = new Date(d); slotEnd.setHours(h + 1, 0, 0, 0)
              const slotEvents = events.filter((e) => {
                const es = new Date(e.start), ee = new Date(e.end)
                return es < slotEnd && ee > slotStart
              })
              return (
                <div key={`${d.toISOString()}-${h}`} className="min-h-[48px] border border-border/50 rounded p-0.5">
                  {slotEvents.map((e) => (
                    <div key={e.id} className={cn('text-[10px] px-1 py-0.5 rounded truncate mb-0.5', TYPE_COLORS[e.color] || TYPE_COLORS.slate)}>
                      {e.title}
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

function DayView({ date, events }: { date: Date; events: CalEvent[] }) {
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
          const slotEvents = dayEvents.filter((e) => {
            const es = new Date(e.start), ee = new Date(e.end)
            return es < slotEnd && ee > slotStart
          })
          return (
            <div key={h} className="flex gap-3 min-h-[56px]">
              <div className="text-xs text-muted-foreground w-16 pt-1">{h}:00</div>
              <div className="flex-1 border-t border-border/50 pt-1 space-y-1">
                {slotEvents.map((e) => (
                  <div key={e.id} className={cn('rounded-lg border p-2', TYPE_COLORS[e.color] || TYPE_COLORS.slate)}>
                    <div className="font-medium text-sm">{e.title}</div>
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

function AgendaView({ events }: { events: CalEvent[] }) {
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
              <Card key={e.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className={cn('h-10 w-1 rounded-full', DOT_COLORS[e.color] || DOT_COLORS.slate)} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{e.title}</div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {format(new Date(e.start), 'h:mm a')}</span>
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {e.location}</span>
                      <Badge variant="outline" className="text-[10px] py-0 h-4">{TYPE_LABELS[e.type] || e.type}</Badge>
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

export function CalendarView() {
  const [view, setView] = React.useState<'month' | 'week' | 'day' | 'agenda'>('month')
  const [date, setDate] = React.useState(new Date())
  const [dialogOpen, setDialogOpen] = React.useState(false)

  const rangeStart = startOfMonth(date)
  const rangeEnd = endOfMonth(date)
  const { data, loading } = useFetch<{ items: CalEvent[] }>(
    `/api/calendar?from=${rangeStart.toISOString()}&to=${rangeEnd.toISOString()}`,
    [date]
  )
  const events = data?.items ?? []

  const navigate = (delta: number) => {
    if (view === 'month') setDate((d) => addMonths(d, delta))
    else if (view === 'week') setDate((d) => addWeeks(d, delta))
    else setDate((d) => addDays(d, delta))
  }

  const upcoming = events
    .filter((e) => new Date(e.start) >= new Date())
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
    .slice(0, 5)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <span>Home</span><span>/</span><span className="text-foreground">Calendar</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Calendar</h1>
            <p className="mt-2 text-muted-foreground">Plan, schedule, and never miss an important academic event.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => toast.success('Exported as .ics')}><Download className="h-3.5 w-3.5 mr-1" /> Export .ics</Button>
            <Button size="sm" onClick={() => toast.success('Added to Google Calendar')}><Plus className="h-3.5 w-3.5 mr-1" /> Google</Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-3.5 w-3.5 mr-1" /> New event</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Create new event</DialogTitle></DialogHeader>
                <div className="space-y-3 py-2">
                  <div><Label>Title</Label><Input placeholder="Event title" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Date</Label><Input type="date" /></div>
                    <div><Label>Time</Label><Input type="time" /></div>
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select defaultValue="SUPERVISOR_MEETING">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>Location</Label><Input placeholder="Room or meeting link" /></div>
                  <Button className="w-full" onClick={() => { setDialogOpen(false); toast.success('Event created') }}>Create event</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </motion.div>

      <div className="mt-6 grid lg:grid-cols-4 gap-6">
        {/* Main calendar */}
        <div className="lg:col-span-3">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(1)}><ChevronRight className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDate(new Date())}>Today</Button>
                  <h2 className="text-lg font-semibold ml-2">
                    {view === 'day' ? format(date, 'MMM d, yyyy') : format(date, 'MMMM yyyy')}
                  </h2>
                </div>
                <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}>
                  <TabsList>
                    <TabsTrigger value="month">Month</TabsTrigger>
                    <TabsTrigger value="week">Week</TabsTrigger>
                    <TabsTrigger value="day">Day</TabsTrigger>
                    <TabsTrigger value="agenda">Agenda</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              {loading ? (
                <div className="h-96 animate-shimmer rounded-lg" />
              ) : (
                <motion.div key={view + date.toISOString()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                  {view === 'month' && <MonthView date={date} events={events} onSelectDate={(d) => { setDate(d); setView('day') }} />}
                  {view === 'week' && <WeekView date={date} events={events} />}
                  {view === 'day' && <DayView date={date} events={events} />}
                  {view === 'agenda' && <AgendaView events={events} />}
                </motion.div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => d && setDate(d)}
                className="p-0"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Event types</CardTitle></CardHeader>
            <CardContent className="space-y-1.5">
              {Object.entries(TYPE_LABELS).map(([k, v], i) => {
                const colors = ['emerald', 'amber', 'rose', 'violet', 'cyan', 'orange', 'pink', 'slate']
                return (
                  <div key={k} className="flex items-center gap-2 text-xs">
                    <span className={cn('h-2.5 w-2.5 rounded-full', DOT_COLORS[colors[i]])} />
                    <span>{v}</span>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">Upcoming</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {upcoming.length === 0 && <p className="text-xs text-muted-foreground">No upcoming events.</p>}
              {upcoming.map((e) => (
                <button key={e.id} onClick={() => { setDate(new Date(e.start)); setView('day') }} className="w-full text-left p-2 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2 w-2 rounded-full', DOT_COLORS[e.color] || DOT_COLORS.slate)} />
                    <span className="text-xs font-medium flex-1 truncate">{e.title}</span>
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 pl-4">{format(new Date(e.start), 'MMM d, h:mm a')}</div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
      <div className="h-8" />
    </div>
  )
}
