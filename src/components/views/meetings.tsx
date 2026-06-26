'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  CalendarClock,
  Clock,
  MapPin,
  Video,
  Plus,
  Users,
  ArrowRight,
  FileText,
  ChevronRight,
  Globe,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import {
  SmartImage,
  EmptyState,
  SectionHeading,
  StatusPill,
} from '@/components/ui-shared'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { format, formatDistanceToNow, isPast, isToday, isTomorrow } from 'date-fns'

/* ---------- helpers ---------- */
interface Participant {
  name: string
  avatar: string
  rsvp: 'YES' | 'MAYBE' | 'NO' | string
}
interface Meeting {
  id: string
  title: string
  description?: string | null
  coverImage?: string | null
  date: string
  duration: number
  location: string
  isOnline: boolean
  meetingLink?: string | null
  participants?: string | null
  agenda?: string | null
  notes?: string | null
  attachments?: string | null
  actionItems?: string | null
  recordingLink?: string | null
  status: string
}

const parse = <T,>(v: string | null | undefined, fallback: T): T => {
  try {
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

const RSVP_DOT: Record<string, string> = {
  YES: 'bg-success',
  MAYBE: 'bg-warning',
  NO: 'bg-destructive',
}

function formatMeetingDate(d: string) {
  const date = new Date(d)
  if (isToday(date)) return `Today · ${format(date, 'h:mm a')}`
  if (isTomorrow(date)) return `Tomorrow · ${format(date, 'h:mm a')}`
  return format(date, 'MMM d · h:mm a')
}

/* ---------- Avatar stack with RSVP dots ---------- */
function RsvpAvatarStack({ participants, max = 4 }: { participants: Participant[]; max?: number }) {
  const visible = participants.slice(0, max)
  const overflow = participants.length - visible.length
  return (
    <div className="flex items-center -space-x-2">
      {visible.map((p, i) => (
        <div key={i} className="relative">
          <Avatar className="size-8 border-2 border-background">
            <AvatarImage src={p.avatar} alt={p.name} />
            <AvatarFallback className="text-[10px]">
              {p.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}
            </AvatarFallback>
          </Avatar>
          <span
            className={cn(
              'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background',
              RSVP_DOT[p.rsvp] || 'bg-muted-foreground'
            )}
          />
        </div>
      ))}
      {overflow > 0 && (
        <div className="size-8 rounded-full border-2 border-background bg-muted text-[10px] font-medium flex items-center justify-center">
          +{overflow}
        </div>
      )}
    </div>
  )
}

/* ---------- Large upcoming meeting card ---------- */
function UpcomingMeetingCard({ m, index }: { m: Meeting; index: number }) {
  const { navigate } = useAppStore()
  const participants = parse<Participant[]>(m.participants, [])
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3) }}
      className="shrink-0 w-[320px] sm:w-[360px]"
    >
      <Card className="p-0 gap-0 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 h-full">
        {/* Header / cover */}
        <div className="relative aspect-[16/8] overflow-hidden">
          {m.coverImage ? (
            <SmartImage src={m.coverImage} alt={m.title} className="absolute inset-0 size-full" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-primary to-accent" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-2">
            {m.isOnline ? (
              <Badge className="bg-primary/90 text-primary-foreground backdrop-blur">
                <Video className="size-3" /> Online
              </Badge>
            ) : (
              <Badge variant="secondary" className="backdrop-blur">
                <MapPin className="size-3" /> In person
              </Badge>
            )}
            <StatusPill status={m.status} className="backdrop-blur bg-background/90" />
          </div>
          <div className="absolute bottom-3 left-3 right-3">
            <div className="text-white/85 text-xs flex items-center gap-1">
              <CalendarClock className="size-3" /> {formatMeetingDate(m.date)}
            </div>
            <h3 className="text-white font-semibold text-lg line-clamp-2 drop-shadow">{m.title}</h3>
          </div>
        </div>
        {/* Body */}
        <CardContent className="p-4 space-y-3 flex-1">
          <p className="text-sm text-muted-foreground line-clamp-2">
            {m.description || 'Working session to align on next steps.'}
          </p>
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-3.5" />
              <span>{m.duration} min</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Users className="size-3.5" />
              <span>{participants.length} attending</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t">
            <RsvpAvatarStack participants={participants} />
            <div className="flex items-center gap-2">
              {m.isOnline && (
                <Button
                  size="sm"
                  onClick={() => {
                    if (m.meetingLink) window.open(m.meetingLink, '_blank')
                    toast.success('Joining meeting', { description: m.title })
                  }}
                >
                  <Video className="size-3.5" /> Join
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate('meeting-detail', { id: m.id })}
              >
                View <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

/* ---------- Compact past meeting row ---------- */
function PastMeetingRow({ m }: { m: Meeting }) {
  const { navigate } = useAppStore()
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-lg border bg-card p-4 hover:shadow-md hover:border-primary/40 transition-all"
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-medium line-clamp-1">{m.title}</h4>
            {m.recordingLink && (
              <Badge variant="secondary" className="text-[10px]">
                <Video className="size-3" /> Recorded
              </Badge>
            )}
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1">
              <CalendarClock className="size-3" />
              {format(new Date(m.date), 'PPP · p')}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              {m.duration} min
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="size-3" />
              {m.isOnline ? 'Online' : m.location}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {m.recordingLink && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.info('Opening recording', { description: m.recordingLink ?? '' })}
            >
              <Video className="size-3.5" /> Watch
            </Button>
          )}
          <Button size="sm" onClick={() => navigate('meeting-detail', { id: m.id })}>
            <FileText className="size-3.5" /> View notes
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

/* ---------- Schedule dialog ---------- */
function ScheduleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [title, setTitle] = React.useState('')
  const [date, setDate] = React.useState('')
  const [time, setTime] = React.useState('')
  const [duration, setDuration] = React.useState('60')
  const [location, setLocation] = React.useState('')
  const [isOnline, setIsOnline] = React.useState(true)
  const [agenda, setAgenda] = React.useState('')

  function handleSave() {
    if (!title.trim()) {
      toast.error('Title required', { description: 'Please give your meeting a name' })
      return
    }
    toast.success('Meeting scheduled', {
      description: `${title} · ${date || 'TBD'} ${time || ''}`,
    })
    onOpenChange(false)
    setTitle('')
    setDate('')
    setTime('')
    setDuration('60')
    setLocation('')
    setIsOnline(true)
    setAgenda('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule a new meeting</DialogTitle>
          <DialogDescription>
            Set up a meeting invite. Participants will be notified automatically.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="m-title">Title</Label>
            <Input
              id="m-title"
              placeholder="Weekly Supervisor Sync"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="m-date">Date</Label>
              <Input id="m-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-time">Time</Label>
              <Input id="m-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="m-dur">Duration (min)</Label>
              <Input id="m-dur" type="number" min="5" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="m-loc">Location</Label>
              <Input
                id="m-loc"
                placeholder={isOnline ? 'Online (Meet)' : 'Engineering Hall B204'}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-2">
              <Globe className="size-4 text-primary" />
              <div>
                <div className="text-sm font-medium">Online meeting</div>
                <div className="text-xs text-muted-foreground">Generate a video link</div>
              </div>
            </div>
            <Switch checked={isOnline} onCheckedChange={setIsOnline} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-agenda">Agenda (optional)</Label>
            <Textarea
              id="m-agenda"
              placeholder="1. Review last week&#10;2. Blockers & risks&#10;3. Action items"
              rows={3}
              value={agenda}
              onChange={(e) => setAgenda(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            <Plus className="size-4" /> Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Main view ---------- */
export function MeetingsView() {
  const { navigate } = useAppStore()
  const [filter, setFilter] = React.useState<'all' | 'upcoming' | 'past' | 'online'>('all')
  const [scheduleOpen, setScheduleOpen] = React.useState(false)
  const { data, loading } = useFetch<{ items: Meeting[] }>('/api/meetings', [])
  const items = data?.items ?? []

  const now = Date.now()
  const upcoming = React.useMemo(
    () => items.filter((m) => new Date(m.date).getTime() >= now).sort((a, b) => +new Date(a.date) - +new Date(b.date)),
    [items, now]
  )
  const past = React.useMemo(
    () => items.filter((m) => new Date(m.date).getTime() < now).sort((a, b) => +new Date(b.date) - +new Date(a.date)),
    [items, now]
  )

  const visibleUpcoming = React.useMemo(() => {
    if (filter === 'past') return []
    if (filter === 'online') return upcoming.filter((m) => m.isOnline)
    return upcoming
  }, [filter, upcoming])

  const visiblePast = React.useMemo(() => {
    if (filter === 'upcoming' || filter === 'online') return []
    if (filter === 'online') return past.filter((m) => m.isOnline)
    return past
  }, [filter, past])

  const counts = {
    all: items.length,
    upcoming: upcoming.length,
    past: past.length,
    online: items.filter((m) => m.isOnline).length,
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Hero header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
      >
        <SectionHeading
          eyebrow="Workspace"
          title="Meetings"
          description="Schedule, join, and review your meetings — all in one place."
        />
        <Button onClick={() => setScheduleOpen(true)} size="lg">
          <Plus className="size-4" /> Schedule meeting
        </Button>
      </motion.div>

      {/* Filter tabs */}
      <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)} className="mb-6">
        <TabsList className="h-9">
          <TabsTrigger value="all" className="text-xs">
            All <Badge variant="secondary" className="ml-1 text-[10px]">{counts.all}</Badge>
          </TabsTrigger>
          <TabsTrigger value="upcoming" className="text-xs">
            Upcoming <Badge variant="secondary" className="ml-1 text-[10px]">{counts.upcoming}</Badge>
          </TabsTrigger>
          <TabsTrigger value="past" className="text-xs">
            Past <Badge variant="secondary" className="ml-1 text-[10px]">{counts.past}</Badge>
          </TabsTrigger>
          <TabsTrigger value="online" className="text-xs">
            Online <Badge variant="secondary" className="ml-1 text-[10px]">{counts.online}</Badge>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Loading */}
      {loading && (
        <div className="space-y-4">
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="w-[340px] shrink-0">
                <div className="aspect-[16/8] rounded-xl bg-muted animate-shimmer" />
                <div className="h-4 w-3/4 bg-muted rounded mt-3 animate-shimmer" />
                <div className="h-3 w-1/2 bg-muted rounded mt-2 animate-shimmer" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty */}
      {!loading && items.length === 0 && (
        <EmptyState
          icon={<Video className="size-16" />}
          title="No meetings yet"
          description="Schedule your first meeting to see it appear here."
          action={
            <Button onClick={() => setScheduleOpen(true)}>
              <Plus className="size-4" /> Schedule meeting
            </Button>
          }
          className="my-16"
        />
      )}

      {/* Upcoming */}
      {!loading && visibleUpcoming.length > 0 && (
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Upcoming</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setFilter('upcoming')}>
              View all <ArrowRight className="size-4" />
            </Button>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-3 no-scrollbar -mx-1 px-1">
            {visibleUpcoming.map((m, i) => (
              <UpcomingMeetingCard key={m.id} m={m} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* Past */}
      {!loading && visiblePast.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Past meetings</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setFilter('past')}>
              View all <ArrowRight className="size-4" />
            </Button>
          </div>
          <div className="space-y-3 max-h-[60vh] overflow-y-auto scrollbar-thin pr-1">
            {visiblePast.map((m) => (
              <PastMeetingRow key={m.id} m={m} />
            ))}
          </div>
        </section>
      )}

      {/* Filtered empty */}
      {!loading && items.length > 0 && visibleUpcoming.length === 0 && visiblePast.length === 0 && (
        <EmptyState
          icon={<CalendarClock className="size-16" />}
          title={`No ${filter} meetings`}
          description="Try a different filter or schedule a new meeting."
          className="my-10"
        />
      )}

      <ScheduleDialog open={scheduleOpen} onOpenChange={setScheduleOpen} />
    </div>
  )
}

export default MeetingsView
