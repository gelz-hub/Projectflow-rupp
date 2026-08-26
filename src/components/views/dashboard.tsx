'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import {
  Home,
  FolderKanban,
  Newspaper,
  BarChart3,
  Sun,
  CloudSun,
  Cloud,
  Quote as QuoteIcon,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Video,
  Users,
  FileText,
  FileImage,
  FileSpreadsheet,
  FileArchive,
  Settings2,
  FileDown,
  Loader2,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Upload,
  ChevronRight,
  RefreshCw,
  CalendarClock,
  GraduationCap,
  ExternalLink,
  Sparkles,
  Wind,
  Droplets,
  ClipboardCheck,
  ShieldCheck,
  Building2,
  type LucideIcon,
} from 'lucide-react'

import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import {
  AnimatedCounter,
  ProgressRing,
  Sparkline,
  StatusPill,
  SmartImage,
  EmptyState,
} from '@/components/ui-shared'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'

/* ------------------------------------------------------------------ */
/* Types & small helpers                                              */
/* ------------------------------------------------------------------ */

interface ProjectItem {
  id: string
  title: string
  description: string
  coverImage: string
  status: string
  progress: number
  deadline: string
  supervisorName: string
  supervisorAvatar?: string | null
  teamMembers?: string | null
  tags?: string | null
}

interface ContentItem {
  id: string
  type: string
  title: string
  excerpt: string
  coverImage: string
  authorName: string
  authorAvatar?: string | null
  eventDate?: string | null
  eventLocation?: string | null
  createdAt: string
  readTime: number
}

interface ActivityItem {
  id: string
  actorName: string
  actorAvatar?: string | null
  verb: string
  objectName: string
  objectLink?: string | null
  context?: string | null
  iconType?: string | null
  createdAt: string
}

interface MeetingItem {
  id: string
  title: string
  coverImage?: string | null
  date: string
  duration: number
  location: string
  isOnline: boolean
  meetingLink?: string | null
  status: string
}

interface CalendarEventItem {
  id: string
  title: string
  type: string
  start: string
  end: string
  location?: string | null
  color: string
}

function daysLeft(date: string | Date): number {
  const d = typeof date === 'string' ? new Date(date) : date
  const diff = d.getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / 86400000))
}

function nameToStudentId(name: string): string {
  // Stable hash → maps an arbitrary actor name to one of the seeded student ids.
  let h = 0
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0
  return `stu-${Math.abs(h) % 15}`
}

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

/* ------------------------------------------------------------------ */
/* Animation variants                                                 */
/* ------------------------------------------------------------------ */

const staggerContainer = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}
const fadeItem = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
}

/* ------------------------------------------------------------------ */
/* Favourites bar                                                     */
/* ------------------------------------------------------------------ */

const FAV_LOOKUP: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
]

function FavouritesBar() {
  const { favourites, navigate, toggleFavourite } = useAppStore()
  return (
    <div className="flex flex-wrap items-center gap-2">
      {FAV_LOOKUP.filter((f) => favourites.includes(f.id)).map((f) => {
        const Icon = f.icon
        return (
          <button
            key={f.id}
            onClick={() => navigate(f.id as never)}
            className="group inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3.5 py-1.5 text-sm font-medium shadow-sm transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-primary hover:shadow-md"
          >
            <Icon className="size-4 text-primary transition-transform group-hover:scale-110" />
            <span>{f.label}</span>
          </button>
        )
      })}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => toggleFavourite('students')}
            className="inline-flex size-8 items-center justify-center rounded-full border border-dashed border-border/60 text-muted-foreground transition-all hover:border-primary/40 hover:text-primary"
            aria-label="Manage favourites"
          >
            <Sparkles className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent>Manage favourites</TooltipContent>
      </Tooltip>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Metric cards                                                       */
/* ------------------------------------------------------------------ */

interface MetricDef {
  label: string
  value: number
  delta: number
  spark: number[]
  icon: LucideIcon
}

const METRICS: MetricDef[] = [
  { label: 'Active Projects', value: 12, delta: 3, spark: [4, 5, 6, 6, 8, 9, 12], icon: FolderKanban },
  { label: 'Pending Reviews', value: 8, delta: -2, spark: [12, 10, 11, 9, 9, 8, 8], icon: GraduationCap },
  { label: 'Publications', value: 24, delta: 5, spark: [10, 12, 14, 16, 19, 22, 24], icon: FileText },
  { label: 'Hours This Week', value: 38, delta: 6, spark: [20, 24, 28, 30, 33, 35, 38], icon: Clock },
]

function MetricCard({ m, index }: { m: MetricDef; index: number }) {
  const Icon = m.icon
  const positive = m.delta >= 0
  return (
    <motion.div variants={fadeItem} custom={index}>
      <Card className="group relative overflow-hidden py-4">
        <CardContent className="space-y-3">
          <div className="flex items-start justify-between">
            <div className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="size-5" />
            </div>
            <div
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                positive ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
              )}
            >
              {positive ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
              {Math.abs(m.delta)}
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight">
              <AnimatedCounter value={m.value} />
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">{m.label}</div>
          </div>
          <div className="flex items-end justify-between">
            <Sparkline
              data={m.spark}
              width={90}
              height={28}
              className={positive ? 'text-success' : 'text-destructive'}
            />
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">7d</span>
          </div>
        </CardContent>
        <div className="pointer-events-none absolute -right-6 -top-6 size-20 rounded-full bg-gradient-to-br from-primary/10 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      </Card>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Upcoming Defense (featured card)                                   */
/* ------------------------------------------------------------------ */

function UpcomingDefenseCard() {
  const { data, loading } = useFetch<{ items: ProjectItem[] }>('/api/projects?featured=true&limit=1', [])
  const project = data?.items?.[0]
  const { navigate } = useAppStore()

  if (loading) {
    return (
      <Card className="overflow-hidden">
        <div className="h-64 animate-shimmer" />
      </Card>
    )
  }
  if (!project) {
    return (
      <Card>
        <CardContent>
          <EmptyState title="No upcoming defense" description="Check back later for scheduled defenses." />
        </CardContent>
      </Card>
    )
  }

  const studentAvatar = `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent('Alex Morgan')}&radius=50`
  const days = daysLeft(project.deadline)

  return (
    <motion.div variants={fadeItem}>
      <Card className="group overflow-hidden border-0 p-0 shadow-lg">
        <div className="relative h-64 sm:h-72">
          <SmartImage
            src={project.coverImage}
            alt={project.title}
            className="absolute inset-0 h-full w-full"
            imgClassName="transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

          {/* Status badge */}
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <Badge className="bg-amber-500/90 text-white backdrop-blur-sm">
              <GraduationCap className="size-3" /> Defense
            </Badge>
            <StatusPill status={project.status} className="backdrop-blur-sm" />
          </div>

          {/* Avatars — student large + supervisor overlapping */}
          <div className="absolute right-4 top-4 flex items-center">
            <Avatar className="size-9 ring-2 ring-white/80">
              <AvatarImage src={project.supervisorAvatar ?? undefined} alt={project.supervisorName} />
              <AvatarFallback>{project.supervisorName.split(' ').map((w) => w[0]).slice(0, 2).join('')}</AvatarFallback>
            </Avatar>
            <Avatar className="-ml-3 size-12 ring-2 ring-white/90">
              <AvatarImage src={studentAvatar} alt="Alex Morgan" />
              <AvatarFallback>AM</AvatarFallback>
            </Avatar>
          </div>

          {/* Bottom content */}
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <div className="mb-1 text-xs uppercase tracking-wider text-white/70">
              {project.supervisorName.split(' ').slice(-1)[0]} Research Group
            </div>
            <h3 className="text-xl sm:text-2xl font-bold leading-tight drop-shadow-sm">
              {project.title}
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/85">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-amber-300" />
                Engineering Hall — Auditorium B
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="size-3.5 text-amber-300" />
                {new Date(project.deadline).toLocaleDateString(undefined, {
                  weekday: 'short', month: 'short', day: 'numeric',
                })} · 10:00 AM
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Button
                size="sm"
                className="bg-amber-500 text-white hover:bg-amber-600"
                onClick={() => navigate('project-detail', { id: project.id })}
              >
                View defense
                <ArrowRight className="size-3.5" />
              </Button>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                in {days} {days === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Project Progress card                                              */
/* ------------------------------------------------------------------ */

function ProjectProgressCard() {
  const { data, loading } = useFetch<{ items: ProjectItem[] }>('/api/projects?limit=3', [])
  const { navigate } = useAppStore()
  const projects = data?.items ?? []

  return (
    <motion.div variants={fadeItem}>
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="text-base">Project Progress</CardTitle>
            <CardDescription>Active projects with live progress tracking</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('projects')}>
            View all
            <ChevronRight className="size-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && (
            <>
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-4">
                  <div className="size-16 animate-shimmer rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-3/4 animate-shimmer rounded" />
                    <div className="h-2 w-1/2 animate-shimmer rounded" />
                  </div>
                </div>
              ))}
            </>
          )}
          {!loading && projects.length === 0 && (
            <EmptyState title="No projects yet" description="Projects will appear here once created." />
          )}
          {projects.map((p) => {
            const dl = daysLeft(p.deadline)
            return (
              <div
                key={p.id}
                className="group flex cursor-pointer gap-4 rounded-xl border border-border/50 p-3 transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm"
                onClick={() => navigate('project-detail', { id: p.id })}
              >
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg">
                  <SmartImage src={p.coverImage} alt={p.title} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="line-clamp-1 text-sm font-semibold group-hover:text-primary">{p.title}</h4>
                    <StatusPill status={p.status} className="shrink-0" />
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <Avatar className="size-5">
                      <AvatarImage src={p.supervisorAvatar ?? undefined} alt={p.supervisorName} />
                      <AvatarFallback className="text-[9px]">
                        {p.supervisorName.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">{p.supervisorName}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                      <CalendarClock className="size-3.5" />
                      {dl === 0 ? 'Due today' : `${dl} day${dl === 1 ? '' : 's'} left`}
                    </div>
                    <ProgressRing value={p.progress} size={36} stroke={4} />
                  </div>
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Activity Feed                                                      */
/* ------------------------------------------------------------------ */

const VERB_META: Record<string, { label: string; color: string; icon: LucideIcon }> = {
  SUBMITTED: { label: 'submitted', color: 'text-info', icon: Upload },
  UPLOADED: { label: 'uploaded', color: 'text-info', icon: Upload },
  APPROVED: { label: 'approved', color: 'text-success', icon: CheckCircle2 },
  COMMENTED: { label: 'commented on', color: 'text-muted-foreground', icon: MessageSquare },
  REJECTED: { label: 'rejected', color: 'text-destructive', icon: XCircle },
  SCHEDULED: { label: 'scheduled', color: 'text-warning', icon: CalendarClock },
  COMPLETED: { label: 'completed', color: 'text-success', icon: CheckCircle2 },
}

const ACTIVITY_TABS = [
  { id: 'all', label: 'All' },
  { id: 'team', label: 'My Team' },
  { id: 'projects', label: 'My Projects' },
  { id: 'department', label: 'Department' },
] as const

type ActivityTabId = (typeof ACTIVITY_TABS)[number]['id']

function ActivityFeed() {
  const { data, loading } = useFetch<{ items: ActivityItem[] }>('/api/activities', [])
  const { navigate } = useAppStore()
  const [tab, setTab] = React.useState<ActivityTabId>('all')
  const [visible, setVisible] = React.useState(8)

  const items = data?.items ?? []

  const filtered = React.useMemo(() => {
    if (tab === 'all') return items
    if (tab === 'team') return items.filter((i) => i.context?.includes('Greenhouse'))
    if (tab === 'projects') return items.filter((i) => i.context?.includes('Quantum'))
    if (tab === 'department') return items.filter((i) => (i.context?.length ?? 0) > 0)
    return items
  }, [items, tab])

  React.useEffect(() => setVisible(8), [tab])

  const shown = filtered.slice(0, visible)
  const hasMore = visible < filtered.length

  return (
    <motion.div variants={fadeItem}>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Activity Feed</CardTitle>
              <CardDescription>Real-time updates across your workspace</CardDescription>
            </div>
            <Tabs value={tab} onValueChange={(v) => setTab(v as ActivityTabId)}>
              <TabsList className="h-8">
                {ACTIVITY_TABS.map((t) => (
                  <TabsTrigger key={t.id} value={t.id} className="text-xs">
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="size-9 animate-shimmer rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/3 animate-shimmer rounded" />
                    <div className="h-2 w-1/3 animate-shimmer rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : shown.length === 0 ? (
            <EmptyState title="No activity" description="Try a different filter tab." />
          ) : (
            <ol className="relative max-h-[28rem] space-y-1 overflow-y-auto scrollbar-thin pr-1">
              {shown.map((a, i) => {
                const meta = VERB_META[a.verb] ?? VERB_META.COMMENTED
                const Icon = meta.icon
                return (
                  <motion.li
                    key={a.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(i * 0.04, 0.4), duration: 0.3 }}
                    className="group relative flex items-start gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50"
                  >
                    {/* timeline dot */}
                    <div className="relative">
                      <Avatar className="size-9">
                        <AvatarImage src={a.actorAvatar ?? undefined} alt={a.actorName} />
                        <AvatarFallback className="text-[10px]">
                          {a.actorName.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <span
                        className={cn(
                          'absolute -bottom-0.5 -right-0.5 inline-flex size-4 items-center justify-center rounded-full bg-background',
                          meta.color
                        )}
                      >
                        <Icon className="size-3" />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="text-sm leading-snug">
                        <button
                          onClick={() => navigate('student-profile', { id: nameToStudentId(a.actorName) })}
                          className="font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {a.actorName}
                        </button>{' '}
                        <span className={cn('font-medium', meta.color)}>{meta.label}</span>{' '}
                        <button
                          onClick={() => navigate('project-detail')}
                          className="font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {a.objectName}
                        </button>
                        {a.context && (
                          <>
                            {' '}
                            <span className="text-muted-foreground">in</span>{' '}
                            <span className="font-medium text-foreground">{a.context}</span>
                          </>
                        )}
                      </p>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  </motion.li>
                )
              })}
              {hasMore && (
                <li className="pt-2 text-center">
                  <Button variant="ghost" size="sm" onClick={() => setVisible((v) => v + 8)}>
                    Load more
                    <ChevronRight className="size-3.5" />
                  </Button>
                </li>
              )}
            </ol>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Widgets                                                            */
/* ------------------------------------------------------------------ */

function WidgetShell({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string
  icon: LucideIcon
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <motion.div variants={fadeItem}>
      <Card className={cn('py-4', className)}>
        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <span className="inline-flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-4" />
            </span>
            {title}
          </CardTitle>
          {action}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </motion.div>
  )
}

/* 1. Weather --------------------------------------------------------- */

// Weather icon mapping
const WEATHER_ICONS: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  'sun': Sun,
  'cloud-sun': CloudSun,
  'cloud': Cloud,
  'cloud-rain': Cloud,
  'cloud-snow': Cloud,
  'cloud-lightning': Cloud,
  'cloud-drizzle': Cloud,
  'fog': Cloud,
}

interface WeatherData {
  city: string
  temperature: number
  feelsLike: number
  humidity: number
  windSpeed: number
  condition: string
  icon: string
  high: number
  low: number
}

function WeatherWidget() {
  const [weather, setWeather] = React.useState<WeatherData | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    fetch('/api/weather')
      .then(r => r.json())
      .then(d => { setWeather(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  if (loading || !weather) {
    return (
      <WidgetShell title="Weather" icon={Sun} action={<Badge variant="secondary">Live</Badge>}>
        <div className="rounded-xl bg-muted/40 p-4 animate-shimmer h-32" />
      </WidgetShell>
    )
  }

  const WeatherIcon = WEATHER_ICONS[weather.icon] || CloudSun

  return (
    <WidgetShell title="Weather" icon={Sun} action={<Badge variant="secondary" className="bg-success/15 text-success">● Live</Badge>}>
      <div className="rounded-xl bg-gradient-to-br from-amber-100 to-amber-50 p-4 dark:from-amber-900/20 dark:to-amber-800/10">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-amber-900 dark:text-amber-200">{weather.city}, Cambodia</div>
            <div className="text-3xl font-bold text-amber-900 dark:text-amber-100">{weather.temperature}°C</div>
            <div className="text-xs text-amber-700 dark:text-amber-300">{weather.condition} · feels like {weather.feelsLike}°C</div>
          </div>
          <motion.div
            animate={{ rotate: [0, 8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="text-amber-500"
          >
            <WeatherIcon className="size-16" strokeWidth={1.5} />
          </motion.div>
        </div>
        <div className="mt-3 flex items-center gap-3 text-xs text-amber-700 dark:text-amber-300">
          <span className="inline-flex items-center gap-1">
            <Wind className="size-3.5" /> {weather.windSpeed} km/h
          </span>
          <span className="inline-flex items-center gap-1">
            <Droplets className="size-3.5" /> {weather.humidity}%
          </span>
          <span className="inline-flex items-center gap-1">
            <ArrowUp className="size-3" /> {weather.high}°
          </span>
          <span className="inline-flex items-center gap-1">
            <ArrowDown className="size-3" /> {weather.low}°
          </span>
        </div>
      </div>
    </WidgetShell>
  )
}

/* 2. Quote of the day ----------------------------------------------- */

const QUOTES: { quote: string; author: string }[] = [
  { quote: 'The important thing is not to stop questioning. Curiosity has its own reason for existing.', author: 'Albert Einstein' },
  { quote: 'Education is not the filling of a pail, but the lighting of a fire.', author: 'William Butler Yeats' },
  { quote: 'Research is creating new knowledge, not just consuming what already exists.', author: 'Neil deGrasse Tyson' },
  { quote: 'The expert in anything was once a beginner.', author: 'Helen Hayes' },
  { quote: 'Innovation distinguishes between a leader and a follower.', author: 'Steve Jobs' },
  { quote: 'The best way to predict the future is to invent it.', author: 'Alan Kay' },
]

function QuoteWidget() {
  const [idx, setIdx] = React.useState(() => new Date().getDate() % QUOTES.length)
  const q = QUOTES[idx]
  return (
    <WidgetShell
      title="Quote of the Day"
      icon={QuoteIcon}
      action={
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              onClick={() => setIdx((i) => (i + 1) % QUOTES.length)}
            >
              <RefreshCw className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Next quote</TooltipContent>
        </Tooltip>
      }
    >
      <motion.blockquote
        key={idx}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative pl-4"
      >
        <span className="absolute left-0 top-0 text-2xl leading-none text-primary/40">“</span>
        <p className="text-sm italic text-foreground/90">{q.quote}</p>
        <footer className="mt-2 text-xs font-medium text-primary">— {q.author}</footer>
      </motion.blockquote>
    </WidgetShell>
  )
}

/* 3. Upcoming Event ------------------------------------------------- */

function UpcomingEventWidget() {
  const { data, loading } = useFetch<{ items: ContentItem[] }>('/api/contents?type=EVENT&limit=1', [])
  const { navigate } = useAppStore()
  const ev = data?.items?.[0]

  if (loading) {
    return (
      <WidgetShell title="Upcoming Event" icon={CalendarIcon}>
        <div className="h-32 animate-shimmer rounded-lg" />
      </WidgetShell>
    )
  }
  if (!ev) {
    return (
      <WidgetShell title="Upcoming Event" icon={CalendarIcon}>
        <EmptyState title="No events" className="py-4" />
      </WidgetShell>
    )
  }

  const days = ev.eventDate ? daysLeft(ev.eventDate) : 0
  return (
    <WidgetShell title="Upcoming Event" icon={CalendarIcon}>
      <div
        className="group cursor-pointer overflow-hidden rounded-lg border border-border/50"
        onClick={() => navigate('news-detail', { id: ev.id })}
      >
        <div className="relative h-28">
          <SmartImage src={ev.coverImage} alt={ev.title} className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute right-2 top-2 rounded-md bg-amber-500/90 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
            in {days} {days === 1 ? 'day' : 'days'}
          </div>
          <div className="absolute inset-x-0 bottom-0 p-2.5">
            <h4 className="line-clamp-2 text-xs font-semibold leading-snug text-white drop-shadow-sm">
              {ev.title}
            </h4>
          </div>
        </div>
        <div className="space-y-1 p-3">
          {ev.eventLocation && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 text-primary" />
              <span className="truncate">{ev.eventLocation}</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarIcon className="size-3.5 text-primary" />
            <span>
              {ev.eventDate
                ? new Date(ev.eventDate).toLocaleDateString(undefined, {
                    weekday: 'short', month: 'short', day: 'numeric',
                  }) + ' · ' +
                  new Date(ev.eventDate).toLocaleTimeString(undefined, {
                    hour: '2-digit', minute: '2-digit',
                  })
                : 'TBA'}
            </span>
          </div>
        </div>
      </div>
    </WidgetShell>
  )
}

/* 4. Deadline Countdown --------------------------------------------- */

function DeadlineCountdownWidget() {
  const { data, loading } = useFetch<{ items: ProjectItem[] }>('/api/projects?limit=1', [])
  const { navigate } = useAppStore()
  const p = data?.items?.[0]

  if (loading) {
    return (
      <WidgetShell title="Deadline Countdown" icon={CalendarClock}>
        <div className="h-24 animate-shimmer rounded-lg" />
      </WidgetShell>
    )
  }
  if (!p) {
    return (
      <WidgetShell title="Deadline Countdown" icon={CalendarClock}>
        <EmptyState title="No deadlines" className="py-4" />
      </WidgetShell>
    )
  }
  const dl = daysLeft(p.deadline)
  return (
    <WidgetShell title="Deadline Countdown" icon={CalendarClock}>
      <div
        className="flex cursor-pointer items-center gap-3"
        onClick={() => navigate('project-detail', { id: p.id })}
      >
        <div className="relative">
          <ProgressRing value={p.progress} size={68} stroke={6} />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="line-clamp-1 text-sm font-semibold">{p.title}</h4>
          <div className="mt-1 text-xs text-muted-foreground">
            {p.supervisorName}
          </div>
          <div className={cn(
            'mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
            dl <= 2 ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
          )}>
            <CalendarClock className="size-3" />
            {dl === 0 ? 'Due today' : `${dl} day${dl === 1 ? '' : 's'} left`}
          </div>
        </div>
      </div>
    </WidgetShell>
  )
}

/* 5. Latest News ---------------------------------------------------- */

function LatestNewsWidget() {
  const { data, loading } = useFetch<{ items: ContentItem[] }>('/api/contents?type=NEWS&limit=3', [])
  const { navigate } = useAppStore()
  const items = data?.items ?? []

  if (loading) {
    return (
      <WidgetShell title="Latest News" icon={Newspaper}>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-9 animate-shimmer rounded" />)}
        </div>
      </WidgetShell>
    )
  }
  return (
    <WidgetShell
      title="Latest News"
      icon={Newspaper}
      action={
        <Button variant="ghost" size="sm" className="h-7" onClick={() => navigate('news')}>
          All
          <ChevronRight className="size-3.5" />
        </Button>
      }
    >
      <ul className="space-y-1">
        {items.map((n, i) => (
          <React.Fragment key={n.id}>
            <li>
              <button
                onClick={() => navigate('news-detail', { id: n.id })}
                className="group flex w-full items-start gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-muted/50"
              >
                <div className="mt-1 size-1.5 shrink-0 rounded-full bg-primary/60" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-medium leading-snug group-hover:text-primary">
                    {n.title}
                  </p>
                  <div className="mt-0.5 text-[10px] text-muted-foreground">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })} · {n.readTime} min read
                  </div>
                </div>
              </button>
            </li>
            {i < items.length - 1 && <Separator className="my-0.5" />}
          </React.Fragment>
        ))}
      </ul>
    </WidgetShell>
  )
}

/* 6. Recent Files --------------------------------------------------- */

const RECENT_FILES = [
  { name: 'Thesis_Draft_v3.pdf', size: '2.4 MB', type: 'pdf' as const, accessed: '2h ago' },
  { name: 'ResearchDataset.csv', size: '18.7 MB', type: 'csv' as const, accessed: '5h ago' },
  { name: 'Poster_Final.png', size: '8.1 MB', type: 'image' as const, accessed: 'yesterday' },
  { name: 'Budget_FY25.xlsx', size: '512 KB', type: 'spreadsheet' as const, accessed: '2d ago' },
  { name: 'CodeBundle.zip', size: '34 MB', type: 'archive' as const, accessed: '3d ago' },
]

const FILE_ICON: Record<string, LucideIcon> = {
  pdf: FileText,
  csv: FileSpreadsheet,
  image: FileImage,
  spreadsheet: FileSpreadsheet,
  archive: FileArchive,
}
const FILE_COLOR: Record<string, string> = {
  pdf: 'bg-rose-500/10 text-rose-500',
  csv: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  image: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  spreadsheet: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  archive: 'bg-muted text-muted-foreground',
}

function RecentFilesWidget() {
  return (
    <WidgetShell title="Recent Files" icon={FileText}>
      <ul className="space-y-1">
        {RECENT_FILES.map((f) => {
          const Icon = FILE_ICON[f.type] ?? FileText
          return (
            <li key={f.name}>
              <button className="group flex w-full items-center gap-3 rounded-md p-1.5 text-left transition-colors hover:bg-muted/50">
                <span className={cn('inline-flex size-8 items-center justify-center rounded-lg', FILE_COLOR[f.type])}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-xs font-medium group-hover:text-primary">{f.name}</p>
                  <div className="text-[10px] text-muted-foreground">
                    {f.size} · {f.accessed}
                  </div>
                </div>
                <ExternalLink className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            </li>
          )
        })}
      </ul>
    </WidgetShell>
  )
}

/* 7. Today's Meetings ----------------------------------------------- */

function TodaysMeetingsWidget() {
  const { data, loading } = useFetch<{ items: MeetingItem[] }>('/api/meetings', [])
  const { navigate } = useAppStore()
  const items = (data?.items ?? []).slice(0, 3)

  if (loading) {
    return (
      <WidgetShell title="Today's Meetings" icon={Video}>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-12 animate-shimmer rounded" />)}
        </div>
      </WidgetShell>
    )
  }
  if (items.length === 0) {
    return (
      <WidgetShell title="Today's Meetings" icon={Video}>
        <EmptyState title="No meetings" className="py-4" />
      </WidgetShell>
    )
  }
  return (
    <WidgetShell title="Today's Meetings" icon={Video}>
      <ul className="space-y-2">
        {items.map((m) => (
          <li
            key={m.id}
            className="group cursor-pointer rounded-lg border border-border/50 p-2.5 transition-colors hover:border-primary/40 hover:bg-primary/5"
            onClick={() => navigate('meeting-detail', { id: m.id })}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="line-clamp-1 text-xs font-semibold group-hover:text-primary">{m.title}</p>
              <Badge variant="outline" className="shrink-0 text-[10px]">
                {new Date(m.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
              </Badge>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
              {m.isOnline ? (
                <>
                  <Video className="size-3 text-primary" />
                  <span>Online</span>
                </>
              ) : (
                <>
                  <MapPin className="size-3 text-primary" />
                  <span className="truncate">{m.location}</span>
                </>
              )}
              <span className="ml-auto inline-flex items-center gap-0.5">
                <Clock className="size-3" /> {m.duration}m
              </span>
            </div>
            {m.isOnline && m.meetingLink && (
              <Button
                size="sm"
                variant="ghost"
                className="mt-1 h-6 w-full px-2 text-[11px] text-primary hover:bg-primary/10"
                onClick={(e) => {
                  e.stopPropagation()
                  window.open(m.meetingLink!, '_blank', 'noopener,noreferrer')
                }}
              >
                Join meeting
                <ArrowRight className="size-3" />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </WidgetShell>
  )
}

/* 8. Academic Calendar ---------------------------------------------- */

const EVENT_COLOR_DOT: Record<string, string> = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  violet: 'bg-violet-500',
  cyan: 'bg-cyan-500',
  orange: 'bg-orange-500',
  pink: 'bg-pink-500',
  slate: 'bg-slate-500',
}

function AcademicCalendarWidget() {
  const now = new Date()
  const from = now.toISOString()
  const to = new Date(now.getTime() + 7 * 86400000).toISOString()
  const { data, loading } = useFetch<{ items: CalendarEventItem[] }>(
    `/api/calendar?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    []
  )
  const items = (data?.items ?? []).slice(0, 5)

  if (loading) {
    return (
      <WidgetShell title="This Week" icon={CalendarClock}>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-10 animate-shimmer rounded" />)}
        </div>
      </WidgetShell>
    )
  }
  if (items.length === 0) {
    return (
      <WidgetShell title="This Week" icon={CalendarClock}>
        <EmptyState title="Nothing scheduled" className="py-4" />
      </WidgetShell>
    )
  }
  return (
    <WidgetShell
      title="This Week"
      icon={CalendarClock}
      action={
        <Button variant="ghost" size="sm" className="h-7" onClick={() => useAppStore.getState().navigate('calendar')}>
          Open
          <ChevronRight className="size-3.5" />
        </Button>
      }
    >
      <ul className="space-y-2">
        {items.map((e) => {
          const d = new Date(e.start)
          const isToday = d.toDateString() === new Date().toDateString()
          return (
            <li key={e.id} className="flex items-start gap-3">
              <div className="flex w-10 shrink-0 flex-col items-center rounded-md bg-muted/40 py-1 text-center">
                <span className="text-[9px] uppercase tracking-wide text-muted-foreground">
                  {d.toLocaleDateString(undefined, { weekday: 'short' })}
                </span>
                <span className="text-sm font-bold leading-tight">{d.getDate()}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-xs font-medium">{e.title}</p>
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className={cn('size-1.5 rounded-full', EVENT_COLOR_DOT[e.color] ?? 'bg-primary')} />
                  <span>
                    {d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    {e.location ? ` · ${e.location}` : ''}
                  </span>
                  {isToday && (
                    <Badge variant="secondary" className="ml-auto h-4 px-1 text-[9px]">Today</Badge>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </WidgetShell>
  )
}

/* ------------------------------------------------------------------ */
/* Widget registry                                                    */
/* ------------------------------------------------------------------ */

const WIDGET_COMPONENTS: Record<string, React.ComponentType> = {
  'weather': WeatherWidget,
  'quote': QuoteWidget,
  'upcoming-event': UpcomingEventWidget,
  'deadline-countdown': DeadlineCountdownWidget,
  'latest-news': LatestNewsWidget,
  'recent-files': RecentFilesWidget,
  'todays-meetings': TodaysMeetingsWidget,
  'academic-calendar': AcademicCalendarWidget,
}

const WIDGET_LABELS: { id: string; label: string; description: string }[] = [
  { id: 'weather', label: 'Weather', description: 'Current conditions & hourly forecast' },
  { id: 'quote', label: 'Quote of the Day', description: 'Daily inspirational quote' },
  { id: 'upcoming-event', label: 'Upcoming Event', description: 'Next event with countdown' },
  { id: 'deadline-countdown', label: 'Deadline Countdown', description: 'Nearest project deadline' },
  { id: 'latest-news', label: 'Latest News', description: 'Top 3 news headlines' },
  { id: 'recent-files', label: 'Recent Files', description: 'Files you recently opened' },
  { id: 'todays-meetings', label: "Today's Meetings", description: 'Agenda with join links' },
  { id: 'academic-calendar', label: 'Academic Calendar', description: "This week's key dates" },
]

/* ------------------------------------------------------------------ */
/* Customize Sheet                                                    */
/* ------------------------------------------------------------------ */

function CustomizeSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { widgets, hiddenWidgets, toggleWidget, resetWidgets } = useAppStore()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Settings2 className="size-4 text-primary" />
            Customize Dashboard
          </SheetTitle>
          <SheetDescription>
            Toggle widgets on or off. Changes are saved automatically.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-4">
          <div className="space-y-2 pb-4">
            {WIDGET_LABELS.map((w) => {
              const hidden = hiddenWidgets.includes(w.id)
              return (
                <div
                  key={w.id}
                  className={cn(
                    'flex items-start justify-between gap-3 rounded-lg border p-3 transition-colors',
                    hidden ? 'border-border/40 bg-muted/30 opacity-60' : 'border-border/60 bg-card'
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{w.label}</p>
                    <p className="text-xs text-muted-foreground">{w.description}</p>
                  </div>
                  <Switch checked={!hidden} onCheckedChange={() => toggleWidget(w.id)} aria-label={`Toggle ${w.label}`} />
                </div>
              )
            })}
          </div>
        </ScrollArea>

        <SheetFooter className="border-t pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {widgets.length - hiddenWidgets.length} of {widgets.length} active
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => resetWidgets()}
            >
              <RefreshCw className="size-3.5" />
              Reset to defaults
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ */
/* DashboardView                                                      */
/* ------------------------------------------------------------------ */
/* RolePanel — shows different content for Student / Supervisor / Admin */
/* ------------------------------------------------------------------ */

function RolePanel() {
  const { user, navigate } = useAppStore()
  if (!user) return null

  if (user.role === 'STUDENT') {
    return (
      <Card className="liquid-glass overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-start gap-4 flex-wrap">
            <div className="h-11 w-11 rounded-xl bg-info/10 text-info grid place-items-center shrink-0">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold mb-1">Your student workspace</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Track your projects, submit weekly reports, and prepare for your defense.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => navigate('my-projects')}>
                  <FolderKanban className="h-3.5 w-3.5 mr-1" /> My Projects
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate('calendar')}>
                  <CalendarIcon className="h-3.5 w-3.5 mr-1" /> My deadlines
                </Button>
                <Button size="sm" variant="ghost" onClick={() => navigate('meetings')}>
                  <Video className="h-3.5 w-3.5 mr-1" /> My meetings
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (user.role === 'SUPERVISOR') {
    return (
      <Card className="liquid-glass overflow-hidden border-accent/20">
        <CardContent className="p-5">
          <div className="flex items-start gap-4 flex-wrap">
            <div className="h-11 w-11 rounded-xl bg-accent/10 text-accent grid place-items-center shrink-0">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold">Supervisor dashboard</h3>
                <Badge className="bg-warning/15 text-warning text-[10px]">4 items need review</Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                You have pending submissions to review and students to support this week.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => navigate('review-queue')} className="bg-accent text-accent-foreground">
                  <ClipboardCheck className="h-3.5 w-3.5 mr-1" /> Open review queue
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate('my-students')}>
                  <Users className="h-3.5 w-3.5 mr-1" /> My students (6)
                </Button>
                <Button size="sm" variant="ghost" onClick={() => navigate('meetings')}>
                  <Video className="h-3.5 w-3.5 mr-1" /> Schedule meeting
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  // ADMIN
  return (
    <Card className="liquid-glass overflow-hidden border-destructive/20">
      <CardContent className="p-5">
        <div className="flex items-start gap-4 flex-wrap">
          <div className="h-11 w-11 rounded-xl bg-destructive/10 text-destructive grid place-items-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold">Campus administration</h3>
              <Badge className="bg-success/15 text-success text-[10px]">All systems operational</Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Manage users, faculties, content moderation, and platform settings across all of RUPP.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => navigate('admin')} className="bg-destructive text-destructive-foreground">
                <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Open admin panel
              </Button>
              <Button size="sm" variant="outline" onClick={() => navigate('students')}>
                <Users className="h-3.5 w-3.5 mr-1" /> All users
              </Button>
              <Button size="sm" variant="ghost" onClick={() => navigate('departments')}>
                <Building2 className="h-3.5 w-3.5 mr-1" /> Faculties
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Proposal Download Button — generates a full FYP proposal DOCX       */
/* ------------------------------------------------------------------ */

function ProposalDownloadButton() {
  const [loading, setLoading] = React.useState(false)

  const handleDownload = async () => {
    if (loading) return
    setLoading(true)
    const toastId = toast.loading('Generating proposal document…', {
      description: 'Building the full 9-chapter FYP proposal as a .docx file.',
    })
    try {
      const res = await fetch('/api/proposals/generate')
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || `Server returned ${res.status}`)
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'RUPP_ProjectFlow_Proposal.docx'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Proposal downloaded', {
        id: toastId,
        description: 'RUPP_ProjectFlow_Proposal.docx — open in Microsoft Word or Google Docs.',
      })
    } catch (err) {
      toast.error('Failed to generate proposal', {
        id: toastId,
        description: err instanceof Error ? err.message : 'Unknown error',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button onClick={handleDownload} disabled={loading} className="bg-primary text-primary-foreground hover:bg-primary/90">
      {loading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <FileDown className="size-4" />
      )}
      <span className="hidden sm:inline">{loading ? 'Generating…' : 'Proposal'}</span>
      <span className="sm:hidden">{loading ? '…' : 'DOCX'}</span>
    </Button>
  )
}

/* ------------------------------------------------------------------ */

export function DashboardView() {
  const { widgets, hiddenWidgets, user } = useAppStore()
  const [customizeOpen, setCustomizeOpen] = React.useState(false)

  const visibleWidgets = widgets.filter((w) => !hiddenWidgets.includes(w))

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  })

  const HONORIFICS = new Set(['dr.', 'dr', 'prof.', 'prof', 'mr.', 'mr', 'mrs.', 'mrs', 'ms.', 'ms'])
  const nameParts = user?.name?.split(' ').filter(Boolean) ?? []
  const firstName = nameParts.find((p) => !HONORIFICS.has(p.toLowerCase())) || nameParts[0] || 'there'

  return (
    <TooltipProvider>
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8"
      >
        {/* Header */}
        <motion.div variants={fadeItem} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-1 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <span className="h-1 w-1 rounded-full bg-primary" />
              {today}
            </div>
            <h1 className="saas-page-title">
              {getGreeting()}, <span className="text-gradient">{firstName}</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Here&apos;s what&apos;s happening across your workspace today.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <ProposalDownloadButton />
            <Button variant="outline" onClick={() => setCustomizeOpen(true)}>
              <Settings2 className="size-4" />
              <span className="hidden sm:inline">Customize</span>
            </Button>
          </div>
        </motion.div>

        {/* Favourites bar */}
        <motion.div variants={fadeItem}>
          <FavouritesBar />
        </motion.div>

        {/* Role-specific panel */}
        <motion.div variants={fadeItem}>
          <RolePanel />
        </motion.div>

        {/* Metric cards */}
        <motion.div variants={staggerContainer} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {METRICS.map((m, i) => (
            <MetricCard key={m.label} m={m} index={i} />
          ))}
        </motion.div>

        {/* Main grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main column (2/3) */}
          <motion.div variants={staggerContainer} className="space-y-6 lg:col-span-2">
            <UpcomingDefenseCard />
            <ProjectProgressCard />
            <ActivityFeed />
          </motion.div>

          {/* Right column widgets (1/3) */}
          <motion.div variants={staggerContainer} className="space-y-4 lg:col-span-1">
            {visibleWidgets.length === 0 && (
              <Card>
                <CardContent>
                  <EmptyState
                    title="No widgets visible"
                    description="Open Customize to enable dashboard widgets."
                    action={
                      <Button size="sm" onClick={() => setCustomizeOpen(true)}>
                        <Settings2 className="size-4" />
                        Customize
                      </Button>
                    }
                  />
                </CardContent>
              </Card>
            )}
            {visibleWidgets.map((id) => {
              const Comp = WIDGET_COMPONENTS[id]
              if (!Comp) return null
              return <Comp key={id} />
            })}
          </motion.div>
        </div>
      </motion.div>

      <CustomizeSheet open={customizeOpen} onOpenChange={setCustomizeOpen} />
    </TooltipProvider>
  )
}
