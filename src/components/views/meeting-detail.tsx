'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowLeft,
  CalendarClock,
  Clock,
  MapPin,
  Video,
  Users,
  Download,
  File as FileIcon,
  Save,
  Play,
  CheckCircle2,
  Circle,
  Loader2,
  ListTodo,
  Paperclip,
  StickyNote,
  Globe,
  ExternalLink,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { SmartImage, EmptyState, StatusPill } from '@/components/ui-shared'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { cn } from '@/lib/utils'
import { format, formatDistanceToNow } from 'date-fns'

/* ---------- helpers ---------- */
interface Participant {
  name: string
  avatar: string
  rsvp: 'YES' | 'MAYBE' | 'NO' | string
}
interface AgendaItem {
  topic: string
  minutes: number
}
interface Attachment {
  name: string
  size: string
}
interface ActionItem {
  task: string
  assignee: string
  due: string
  status: 'OPEN' | 'IN_PROGRESS' | 'DONE' | string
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
const RSVP_LABEL: Record<string, string> = {
  YES: 'Going',
  MAYBE: 'Maybe',
  NO: 'Not going',
}
const ACTION_STATUS = {
  OPEN: { label: 'Open', cls: 'bg-info/15 text-info' },
  IN_PROGRESS: { label: 'In progress', cls: 'bg-warning/15 text-warning' },
  DONE: { label: 'Done', cls: 'bg-success/15 text-success' },
} as const

const FILE_TYPES: Record<string, { color: string; label: string }> = {
  pdf: { color: 'text-destructive', label: 'PDF' },
  doc: { color: 'text-info', label: 'DOC' },
  xls: { color: 'text-success', label: 'XLS' },
  img: { color: 'text-primary', label: 'IMG' },
  default: { color: 'text-muted-foreground', label: 'FILE' },
}
function getFileType(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') return FILE_TYPES.pdf
  if (['doc', 'docx'].includes(ext)) return FILE_TYPES.doc
  if (['xls', 'xlsx', 'csv'].includes(ext)) return FILE_TYPES.xls
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return FILE_TYPES.img
  return FILE_TYPES.default
}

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
      setActionItems(parse<ActionItem[]>(data.item.actionItems, []))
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
      toast.success('Action item updated')
    } catch {
      toast.error('Failed to save action item')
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
      toast.error('Failed to save notes')
    } finally {
      setSavingNotes(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-4">
        <div className="h-6 w-1/3 bg-muted rounded animate-shimmer" />
        <div className="aspect-[16/6] rounded-xl bg-muted animate-shimmer" />
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-xl animate-shimmer" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !data?.item) {
    return (
      <div className="p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState
          title="Meeting not found"
          description="The meeting you are looking for could not be loaded."
          action={
            <Button onClick={() => navigate('meetings')}>
              <ArrowLeft className="size-4" /> Back to meetings
            </Button>
          }
        />
      </div>
    )
  }

  const m = data.item
  const participants = parse<Participant[]>(m.participants, [])
  const agenda = parse<AgendaItem[]>(m.agenda, [])
  const attachments = parse<Attachment[]>(m.attachments, [])
  const totalAgendaMinutes = agenda.reduce((s, a) => s + a.minutes, 0) || m.duration
  const totalAction = actionItems.length
  const doneAction = actionItems.filter((a) => a.status === 'DONE').length

  return (
    <div className="pb-10">
      {/* Breadcrumb */}
      <div className="px-4 sm:px-6 lg:px-8 pt-4 max-w-7xl mx-auto">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <button onClick={() => navigate('dashboard')}>Home</button>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <button onClick={() => navigate('meetings')}>Meetings</button>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="line-clamp-1">{m.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Cover */}
      <div className="px-4 sm:px-6 lg:px-8 mt-4 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative rounded-2xl overflow-hidden border"
        >
          <div className="relative aspect-[16/6]">
            {m.coverImage ? (
              <SmartImage src={m.coverImage} alt={m.title} className="absolute inset-0 size-full" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-accent animate-gradient" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          </div>
          {/* Cover content */}
          <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8">
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <StatusPill status={m.status} className="backdrop-blur bg-background/90" />
              {m.isOnline ? (
                <Badge className="bg-primary/90 text-primary-foreground backdrop-blur">
                  <Video className="size-3" /> Online
                </Badge>
              ) : (
                <Badge variant="secondary" className="backdrop-blur">
                  <MapPin className="size-3" /> In person
                </Badge>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-white drop-shadow">{m.title}</h1>
            {m.description && (
              <p className="mt-2 text-white/85 text-sm sm:text-base max-w-2xl line-clamp-2">{m.description}</p>
            )}
            <div className="mt-4 flex items-center gap-4 flex-wrap text-white/90 text-sm">
              <span className="flex items-center gap-1.5">
                <CalendarClock className="size-4" />
                {format(new Date(m.date), 'EEE, MMM d · h:mm a')}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="size-4" />
                {m.duration} minutes
              </span>
              <span className="flex items-center gap-1.5">
                {m.isOnline ? <Globe className="size-4" /> : <MapPin className="size-4" />}
                {m.isOnline ? 'Online' : m.location}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Back + Join buttons */}
        <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => navigate('meetings')}>
            <ArrowLeft className="size-4" /> Back
          </Button>
          {m.isOnline && m.meetingLink && (
            <Button
              size="sm"
              onClick={() => {
                window.open(m.meetingLink!, '_blank')
                toast.success('Joining meeting', { description: m.title })
              }}
            >
              <Video className="size-4" /> Join meeting
              <ExternalLink className="size-3.5" />
            </Button>
          )}
        </div>

        {/* Body grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: agenda + notes + recording */}
          <div className="lg:col-span-2 space-y-6">
            {/* Recording */}
            {m.recordingLink && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Video className="size-4 text-primary" /> Meeting Recording
                  </CardTitle>
                  <CardDescription>Recorded session is available for playback.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-xl overflow-hidden border bg-muted aspect-video flex items-center justify-center relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10" />
                    <Button
                      size="lg"
                      className="relative z-10 rounded-full size-16 p-0"
                      onClick={() => toast.info('Opening recording', { description: m.recordingLink ?? '' })}
                    >
                      <Play className="size-6 fill-current" />
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => toast.info('Opening recording', { description: m.recordingLink ?? '' })}
                  >
                    <Video className="size-4" /> Watch recording
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Agenda */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ListTodo className="size-4 text-primary" /> Agenda
                </CardTitle>
                <CardDescription>
                  {agenda.length} topics · {totalAgendaMinutes} minutes allocated
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {agenda.length === 0 && (
                  <p className="text-sm text-muted-foreground">No agenda items.</p>
                )}
                {agenda.map((a, i) => {
                  const pct = Math.round((a.minutes / totalAgendaMinutes) * 100)
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: i * 0.04 }}
                      className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors"
                    >
                      <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0">
                        {i + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium truncate">{a.topic}</span>
                          <span className="text-xs text-muted-foreground shrink-0">{a.minutes} min</span>
                        </div>
                        <Progress value={pct} className="mt-2 h-1.5" />
                      </div>
                    </motion.div>
                  )
                })}
              </CardContent>
            </Card>

            {/* Notes */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <StickyNote className="size-4 text-primary" /> Meeting Notes
                </CardTitle>
                <CardDescription>Edit live during the meeting — changes are auto-saved as drafts.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={8}
                  placeholder="Capture key decisions, discussion points, and follow-ups…"
                  className="resize-y"
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {notes.length} characters · Last edited {formatDistanceToNow(new Date(m.date), { addSuffix: true })}
                  </span>
                  <Button size="sm" onClick={saveNotes} disabled={savingNotes}>
                    {savingNotes ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Saving…
                      </>
                    ) : (
                      <>
                        <Save className="size-4" /> Save notes
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Participants */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="size-4 text-primary" /> Participants
                </CardTitle>
                <CardDescription>{participants.length} invited</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {participants.map((p, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-lg border p-2">
                      <div className="relative shrink-0">
                        <Avatar className="size-8">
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
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{p.name}</div>
                        <div className="text-[10px] text-muted-foreground">{RSVP_LABEL[p.rsvp] || p.rsvp}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {/* RSVP legend */}
                <Separator className="my-3" />
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-success" /> Going</span>
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-warning" /> Maybe</span>
                  <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-destructive" /> Declined</span>
                </div>
              </CardContent>
            </Card>

            {/* Location / meeting link */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Location</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2 text-sm">
                  {m.isOnline ? <Globe className="size-4 text-primary mt-0.5" /> : <MapPin className="size-4 text-primary mt-0.5" />}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{m.isOnline ? 'Online meeting' : m.location}</div>
                    {m.isOnline && m.meetingLink && (
                      <a
                        href={m.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-primary hover:underline truncate block"
                      >
                        {m.meetingLink}
                      </a>
                    )}
                  </div>
                </div>
                {m.isOnline && m.meetingLink && (
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      window.open(m.meetingLink!, '_blank')
                      toast.success('Joining meeting', { description: m.title })
                    }}
                  >
                    <Video className="size-4" /> Join meeting
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Action items */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ListTodo className="size-4 text-primary" /> Action Items
                </CardTitle>
                <CardDescription>
                  {doneAction}/{totalAction} completed
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {actionItems.length === 0 && (
                  <p className="text-sm text-muted-foreground">No action items yet.</p>
                )}
                {actionItems.map((a, i) => {
                  const status = ACTION_STATUS[a.status as keyof typeof ACTION_STATUS] ?? ACTION_STATUS.OPEN
                  return (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/40 transition-colors"
                    >
                      <Checkbox
                        checked={a.status === 'DONE'}
                        onCheckedChange={() => toggleAction(i)}
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className={cn('text-sm font-medium', a.status === 'DONE' && 'line-through text-muted-foreground')}>
                          {a.task}
                        </div>
                        <div className="mt-1 flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Avatar className="size-4">
                              <AvatarImage src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(a.assignee)}&radius=50`} alt={a.assignee} />
                              <AvatarFallback className="text-[8px]">
                                {a.assignee.split(' ').map((x) => x[0]).slice(0, 2).join('')}
                              </AvatarFallback>
                            </Avatar>
                            {a.assignee}
                          </span>
                          <span className="text-xs text-muted-foreground">·</span>
                          <span className="text-xs text-muted-foreground">
                            Due {format(new Date(a.due), 'MMM d')}
                          </span>
                          <Badge className={cn('text-[10px] ml-auto', status.cls)}>
                            {status.label}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Paperclip className="size-4 text-primary" /> Attachments
                </CardTitle>
                <CardDescription>{attachments.length} files</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {attachments.length === 0 && (
                  <p className="text-sm text-muted-foreground">No attachments.</p>
                )}
                {attachments.map((f, i) => {
                  const ft = getFileType(f.name)
                  return (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg border p-2 hover:bg-muted/40 transition-colors"
                    >
                      <div className="size-9 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <FileIcon className={cn('size-4', ft.color)} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{f.name}</div>
                        <div className="text-xs text-muted-foreground">{f.size}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => toast.info('Download started', { description: f.name })}
                      >
                        <Download className="size-4" />
                      </Button>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MeetingDetailView
