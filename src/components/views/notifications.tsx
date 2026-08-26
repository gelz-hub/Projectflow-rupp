'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'

import { useAppStore, type ViewId } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import { EmptyState } from '@/components/ui-shared'

import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

import {
  Bell,
  CheckCheck,
  Trash2,
  Archive,
  Inbox,
  AtSign,
  Settings2,
  Sparkles,
  Mail,
  Smartphone,
  Monitor,
  Users,
  MessageSquare,
  FileCheck2,
  CalendarClock,
  Server,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react'

/* -------------------------------------------------------------------------- */
/*  Types & constants                                                         */
/* -------------------------------------------------------------------------- */

interface Notif {
  id: string
  actorName: string
  actorAvatar: string | null
  message: string
  type: string
  priority: string
  read: boolean
  link: string | null
  imageUrl: string | null
  createdAt: string
}

type FilterId = 'ALL' | 'UNREAD' | 'MENTIONS' | 'SYSTEM'

const FILTERS: { id: FilterId; label: string; icon: LucideIcon }[] = [
  { id: 'ALL', label: 'All', icon: Inbox },
  { id: 'UNREAD', label: 'Unread', icon: Bell },
  { id: 'MENTIONS', label: 'Mentions', icon: AtSign },
  { id: 'SYSTEM', label: 'System', icon: Settings2 },
]

const PAGE_SIZE = 20

const PRIORITY_STYLE: Record<string, { label: string; cls: string; dot: string }> = {
  URGENT: {
    label: 'Urgent',
    cls: 'bg-destructive/12 text-destructive border-destructive/25',
    dot: 'bg-destructive',
  },
  IMPORTANT: {
    label: 'Important',
    cls: 'bg-accent/15 text-accent-foreground border-accent/30',
    dot: 'bg-accent',
  },
  NORMAL: {
    label: 'Normal',
    cls: 'bg-muted text-muted-foreground border-border',
    dot: 'bg-muted-foreground/50',
  },
}

const TYPE_ICON: Record<string, LucideIcon> = {
  MENTION: AtSign,
  ASSIGNMENT: Users,
  COMMENT: MessageSquare,
  APPROVAL: FileCheck2,
  DEADLINE: CalendarClock,
  SYSTEM: Server,
}

const VALID_VIEWS: ViewId[] = [
  'landing',
  'dashboard',
  'news',
  'news-detail',
  'gallery',
  'departments',
  'department-detail',
  'students',
  'student-profile',
  'projects',
  'project-detail',
  'analytics',
  'calendar',
  'meetings',
  'meeting-detail',
  'notifications',
  'admin',
]

function parseLink(link: string | null): ViewId {
  if (!link) return 'dashboard'
  const cleaned = link.replace(/^\/+/, '').split('?')[0].split('/')[0]
  if (VALID_VIEWS.includes(cleaned as ViewId)) return cleaned as ViewId
  return 'dashboard'
}

/* -------------------------------------------------------------------------- */
/*  Preferences sheet                                                         */
/* -------------------------------------------------------------------------- */

interface Prefs {
  email: boolean
  push: boolean
  inApp: boolean
  categories: Record<string, boolean>
}

const DEFAULT_PREFS: Prefs = {
  email: true,
  push: true,
  inApp: true,
  categories: {
    MENTION: true,
    ASSIGNMENT: true,
    COMMENT: true,
    APPROVAL: true,
    DEADLINE: true,
    SYSTEM: true,
  },
}

const CATEGORY_DEFS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'MENTION', label: 'Mentions', icon: AtSign },
  { id: 'ASSIGNMENT', label: 'Assignments', icon: Users },
  { id: 'COMMENT', label: 'Comments', icon: MessageSquare },
  { id: 'APPROVAL', label: 'Approvals', icon: FileCheck2 },
  { id: 'DEADLINE', label: 'Deadlines', icon: CalendarClock },
  { id: 'SYSTEM', label: 'System', icon: Server },
]

const CHANNEL_DEFS: { id: keyof Pick<Prefs, 'email' | 'push' | 'inApp'>; label: string; desc: string; icon: LucideIcon }[] = [
  { id: 'email', label: 'Email notifications', desc: 'Daily digest delivered to your inbox', icon: Mail },
  { id: 'push', label: 'Push notifications', desc: 'Real-time alerts on your devices', icon: Smartphone },
  { id: 'inApp', label: 'In-app notifications', desc: 'Show notifications inside RUPP ProjectFlow', icon: Monitor },
]

export function PreferencesSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [prefs, setPrefs] = React.useState<Prefs>(() => {
    // Load from localStorage on mount so preferences persist across reloads
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('rupp-notif-prefs')
        if (saved) return { ...DEFAULT_PREFS, ...JSON.parse(saved) }
      } catch {}
    }
    return DEFAULT_PREFS
  })

  const setChannel = (id: keyof Prefs, v: boolean) =>
    setPrefs((p) => ({ ...p, [id]: v }))
  const setCat = (id: string, v: boolean) =>
    setPrefs((p) => ({ ...p, categories: { ...p.categories, [id]: v } }))

  const save = () => {
    // Persist to localStorage so preferences survive page reloads
    try {
      localStorage.setItem('rupp-notif-prefs', JSON.stringify(prefs))
    } catch {}
    toast.success('Preferences saved', {
      description: 'Your notification settings have been updated.',
    })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
        <SheetHeader className="px-6 pt-6 pb-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-primary" />
            Notification preferences
          </SheetTitle>
          <SheetDescription>
            Choose how and when you want to be notified.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">
          {/* Channels */}
          <div className="space-y-1">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Channels
            </h4>
            {CHANNEL_DEFS.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <c.icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-tight">{c.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{c.desc}</p>
                  </div>
                </div>
                <Switch
                  checked={prefs[c.id]}
                  onCheckedChange={(v) => setChannel(c.id, v)}
                />
              </div>
            ))}
          </div>

          <Separator className="my-5" />

          {/* Categories */}
          <div className="space-y-1">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Categories
            </h4>
            {CATEGORY_DEFS.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent/15 text-accent-foreground">
                    <c.icon className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-medium">{c.label}</p>
                </div>
                <Switch
                  checked={prefs.categories[c.id]}
                  onCheckedChange={(v) => setCat(c.id, v)}
                />
              </div>
            ))}
          </div>
        </div>

        <SheetFooter className="px-6 py-4 border-t flex-row gap-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={save}>
            Save preferences
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/* -------------------------------------------------------------------------- */
/*  Skeleton row                                                              */
/* -------------------------------------------------------------------------- */

function NotifSkeletonRow() {
  return (
    <div className="flex items-start gap-4 px-4 sm:px-6 py-4">
      <Skeleton className="h-10 w-10 rounded-full shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="h-10 w-10 rounded-md shrink-0 hidden sm:block" />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Notification row                                                          */
/* -------------------------------------------------------------------------- */

function NotifRow({
  n,
  index,
  onAction,
  onClick,
}: {
  n: Notif
  index: number
  onAction: (id: string, kind: 'READ' | 'ARCHIVE' | 'DELETE') => void
  onClick: (n: Notif) => void
}) {
  const isSystem = n.actorName === 'System'
  const TypeIcon = TYPE_ICON[n.type] ?? Bell
  const prio = PRIORITY_STYLE[n.priority] ?? PRIORITY_STYLE.NORMAL

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.035, 0.4), ease: 'easeOut' }}
      whileHover={{ y: -1 }}
      className={cn(
        'group relative flex items-start gap-4 px-4 sm:px-6 py-4 cursor-pointer transition-colors',
        'border-b border-border/60 last:border-b-0',
        !n.read
          ? 'bg-primary/[0.06] hover:bg-primary/[0.1]'
          : 'hover:bg-muted/40'
      )}
      onClick={() => onClick(n)}
    >
      {/* Unread dot */}
      {!n.read && (
        <span
          aria-hidden
          className="absolute left-1.5 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-primary shadow-[0_0_0_3px_var(--primary)/15] animate-pulse"
        />
      )}

      {/* Avatar or system icon */}
      <div className="relative shrink-0">
        {isSystem ? (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-accent/30 to-primary/20 text-accent-foreground border border-accent/30">
            <TypeIcon className="h-4 w-4" />
          </div>
        ) : (
          <Avatar className="h-10 w-10 ring-2 ring-background">
            <AvatarImage src={n.actorAvatar || undefined} />
            <AvatarFallback className="bg-primary/15 text-primary text-sm font-semibold">
              {n.actorName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        )}
        <span className={cn('absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background', prio.dot)} />
      </div>

      {/* Body */}
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug">
          <span className={cn('font-semibold', !n.read && 'text-foreground')}>
            {n.actorName}
          </span>{' '}
          <span className="text-muted-foreground">{n.message}</span>
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[11px] text-muted-foreground">
            {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
          </span>
          <span className="text-muted-foreground/40">·</span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[10px] font-medium',
              prio.cls
            )}
          >
            {prio.label}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <TypeIcon className="h-3 w-3" />
            {n.type.charAt(0).toUpperCase() + n.type.slice(1).toLowerCase()}
          </span>
        </div>
      </div>

      {/* Image thumbnail */}
      {n.imageUrl && (
        <div className="hidden sm:block shrink-0">
          <img
            src={n.imageUrl}
            alt=""
            loading="lazy"
            className="h-10 w-10 rounded-md object-cover border border-border"
          />
        </div>
      )}

      {/* Hover actions */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-background/95 backdrop-blur-sm rounded-md border border-border/60 shadow-sm p-0.5">
        {!n.read && (
          <button
            type="button"
            aria-label="Mark as read"
            title="Mark as read"
            className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-primary/15 hover:text-primary transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onAction(n.id, 'READ')
            }}
          >
            <CheckCheck className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          aria-label="Archive"
          title="Archive"
          className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-accent/20 hover:text-accent-foreground transition-colors"
          onClick={(e) => {
            e.stopPropagation()
            onAction(n.id, 'ARCHIVE')
          }}
        >
          <Archive className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Delete"
          title="Delete"
          className="flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors"
          onClick={(e) => {
            e.stopPropagation()
            onAction(n.id, 'DELETE')
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Main view                                                                 */
/* -------------------------------------------------------------------------- */

export function NotificationsView() {
  const { navigate, user } = useAppStore()

  const [filter, setFilter] = React.useState<FilterId>('ALL')
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE)
  const [prefsOpen, setPrefsOpen] = React.useState(false)
  const [loadingMore, setLoadingMore] = React.useState(false)
  const [initialAnimated, setInitialAnimated] = React.useState(false)

  const url = `/api/notifications?filter=${filter}&userId=${user?.id ?? ''}`
  const { data, loading, refetch, setData } = useFetch<{ items: Notif[]; unreadCount: number }>(
    url,
    [filter, user?.id]
  )

  const items = data?.items ?? []
  const totalCount = items.length
  const visible = items.slice(0, visibleCount)
  const hasMore = visibleCount < totalCount

  /* Per-notification actions --------------------------------------------- */
  const patch = async (body: Record<string, unknown>) => {
    const res = await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error('Request failed')
    return res.json()
  }

  const onAction = async (id: string, kind: 'READ' | 'ARCHIVE' | 'DELETE') => {
    // Optimistic UI update
    if (kind === 'READ') {
      setData((d) =>
        d
          ? {
              ...d,
              items: d.items.map((it) => (it.id === id ? { ...it, read: true } : it)),
              unreadCount: Math.max(0, d.unreadCount - 1),
            }
          : d
      )
    } else {
      // ARCHIVE behaves like delete for now (no archive store) — remove from view
      setData((d) =>
        d
          ? {
              ...d,
              items: d.items.filter((it) => it.id !== id),
              unreadCount: d.items.find((it) => it.id === id && !it.read)
                ? Math.max(0, d.unreadCount - 1)
                : d.unreadCount,
            }
          : d
      )
    }
    try {
      await patch({ id, action: kind })
      toast.success(
        kind === 'READ' ? 'Marked as read' : kind === 'ARCHIVE' ? 'Archived' : 'Deleted'
      )
    } catch {
      toast.error('Something went wrong')
      refetch()
    }
  }

  const markAllRead = async () => {
    setData((d) => (d ? { ...d, items: d.items.map((it) => ({ ...it, read: true })), unreadCount: 0 } : d))
    try {
      await patch({ action: 'READ_ALL', userId: user?.id })
      toast.success('All caught up', { description: 'Marked every notification as read.' })
    } catch {
      toast.error('Could not mark all as read')
      refetch()
    }
  }

  const clearAll = async () => {
    setData((d) => (d ? { ...d, items: [], unreadCount: 0 } : d))
    try {
      await patch({ action: 'CLEAR_ALL', userId: user?.id })
      toast.success('Notifications cleared')
    } catch {
      toast.error('Could not clear notifications')
      refetch()
    }
  }

  const onRowClick = (n: Notif) => {
    if (!n.read) onAction(n.id, 'READ')
    navigate(parseLink(n.link))
  }

  /* Reset pagination when filter changes --------------------------------- */
  React.useEffect(() => {
    setVisibleCount(PAGE_SIZE)
    setInitialAnimated(false)
  }, [filter])

  React.useEffect(() => {
    // After first successful data render, allow stagger to "complete"
    if (!loading && !initialAnimated) {
      const t = setTimeout(() => setInitialAnimated(true), 600)
      return () => clearTimeout(t)
    }
  }, [loading, initialAnimated])

  /* Real-time polling ---------------------------------------------------- */
  const lastUnreadRef = React.useRef<number | null>(null)
  const seenIdsRef = React.useRef<Set<string>>(new Set())

  React.useEffect(() => {
    if (!data) return
    if (lastUnreadRef.current === null) {
      // Initial baseline
      lastUnreadRef.current = data.unreadCount
      data.items.forEach((it) => seenIdsRef.current.add(it.id))
      return
    }
    const newItems = data.items.filter((it) => !seenIdsRef.current.has(it.id))
    if (newItems.length > 0) {
      newItems.forEach((it) => seenIdsRef.current.add(it.id))
      const delta = data.unreadCount - lastUnreadRef.current
      if (delta > 0 || newItems.length > 0) {
        toast(`${newItems.length} new notification${newItems.length > 1 ? 's' : ''}`, {
          description: newItems[0]
            ? `${newItems[0].actorName}: ${newItems[0].message}`.slice(0, 90)
            : undefined,
          action: {
            label: 'Refresh',
            onClick: () => refetch(),
          },
        })
      }
    }
    lastUnreadRef.current = data.unreadCount
  }, [data?.items])

  React.useEffect(() => {
    const interval = setInterval(() => {
      refetch()
    }, 30_000)
    return () => clearInterval(interval)
  }, [filter])

  /* Infinite scroll ------------------------------------------------------ */
  const sentinelRef = React.useRef<HTMLDivElement | null>(null)
  const loadMore = React.useCallback(() => {
    if (!hasMore || loadingMore) return
    setLoadingMore(true)
    // Simulate network delay for batched fetch feel
    setTimeout(() => {
      setVisibleCount((c) => Math.min(c + PAGE_SIZE, totalCount))
      setLoadingMore(false)
    }, 400)
  }, [hasMore, loadingMore, totalCount])

  React.useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore()
      },
      { rootMargin: '120px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [loadMore])

  /* Filter counts (from full server data — only ALL has the total) ------- */
  const counts = React.useMemo(() => {
    const c: Record<FilterId, number | null> = {
      ALL: data?.items.length ?? null,
      UNREAD: data?.unreadCount ?? null,
      MENTIONS: null,
      SYSTEM: null,
    }
    if (data?.items) {
      c.MENTIONS = data.items.filter((i) => i.type === 'MENTION').length
      c.SYSTEM = data.items.filter((i) => i.actorName === 'System').length
    }
    return c
  }, [data])

  const showEmpty = !loading && totalCount === 0

  /* Render --------------------------------------------------------------- */
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Top gradient backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-64 -z-10 opacity-70"
        style={{
          background:
            'radial-gradient(60% 80% at 50% 0%, color-mix(in oklch, var(--primary) 14%, transparent), transparent 70%)',
        }}
      />

      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6 flex-1">
        {/* Header */}
        <header className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="saas-page-title">Notifications</h1>
                {/* Live indicator */}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
                  </span>
                  Live
                </span>
              </div>
              <p className="text-sm text-muted-foreground max-w-xl">
                Stay on top of everything happening across your projects.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={markAllRead}
                disabled={!data?.unreadCount}
                className="gap-1.5"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Mark all as read</span>
                <span className="sm:hidden">Mark all</span>
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={totalCount === 0}
                    className="gap-1.5 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Clear all</span>
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear all notifications?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently remove every notification from your inbox. This action
                      cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={clearAll}
                      className="bg-destructive text-white hover:bg-destructive/90"
                    >
                      Clear all
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <Button
                variant="outline"
                size="icon"
                onClick={() => setPrefsOpen(true)}
                aria-label="Notification preferences"
                title="Preferences"
              >
                <Settings2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Filter tabs */}
          <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterId)}>
            <div className="w-full overflow-x-auto scrollbar-thin -mx-1 px-1 pb-1">
              <TabsList className="bg-muted/60 h-auto p-1 gap-0.5">
                {FILTERS.map((f) => {
                  const count = counts[f.id]
                  return (
                    <TabsTrigger
                      key={f.id}
                      value={f.id}
                      className="gap-1.5 px-3 py-1.5 data-[state=active]:bg-background"
                    >
                      <f.icon className="h-3.5 w-3.5" />
                      <span className="text-xs font-medium">{f.label}</span>
                      {count !== null && count > 0 && (
                        <Badge
                          variant="secondary"
                          className={cn(
                            'ml-1 h-4 min-w-4 px-1 text-[10px] justify-center',
                            f.id === 'UNREAD'
                              ? 'bg-primary/15 text-primary'
                              : 'bg-muted-foreground/15 text-muted-foreground'
                          )}
                        >
                          {count}
                        </Badge>
                      )}
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </div>
          </Tabs>
        </header>

        {/* List */}
        <Card className="flex-1 overflow-hidden p-0 gap-0 shadow-sm">
          <div className="max-h-[calc(100vh-280px)] overflow-y-auto scrollbar-thin">
            {/* Loading skeleton (initial) */}
            {loading && (
              <div className="divide-y divide-border/60">
                {Array.from({ length: 5 }).map((_, i) => (
                  <NotifSkeletonRow key={i} />
                ))}
              </div>
            )}

            {/* Empty state */}
            {showEmpty && (
              <div className="p-6">
                <EmptyState
                  title="You're all caught up"
                  description="No notifications to show here. New activity will appear in this list."
                  icon={
                    <svg width="96" height="80" viewBox="0 0 96 80" fill="none">
                      <rect
                        x="12"
                        y="18"
                        width="72"
                        height="52"
                        rx="10"
                        stroke="currentColor"
                        strokeWidth="2"
                        fill="none"
                      />
                      <path
                        d="M12 32h72"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                      <circle cx="22" cy="25" r="2" fill="currentColor" />
                      <circle cx="30" cy="25" r="2" fill="currentColor" />
                      <circle cx="38" cy="25" r="2" fill="currentColor" />
                      {/* Bell inside */}
                      <path
                        d="M48 50a6 6 0 0 0 6-6v-2c0-3.5-2.5-6-6-6s-6 2.5-6 6v2a6 6 0 0 0 6 6Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        fill="none"
                      />
                      <path
                        d="M44 50v1a4 4 0 0 0 8 0v-1"
                        stroke="currentColor"
                        strokeWidth="2"
                        fill="none"
                        strokeLinecap="round"
                      />
                      {/* Sparkles */}
                      <path
                        d="M72 38l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5 1.5-3Z"
                        fill="currentColor"
                        opacity="0.5"
                      />
                    </svg>
                  }
                  action={
                    <Button
                      onClick={() => navigate('projects')}
                      className="gap-1.5"
                    >
                      <Sparkles className="h-4 w-4" />
                      Browse projects
                    </Button>
                  }
                />
              </div>
            )}

            {/* Notification rows */}
            {!loading && !showEmpty && (
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((n, i) => (
                  <NotifRow
                    key={n.id}
                    n={n}
                    index={i}
                    onAction={onAction}
                    onClick={onRowClick}
                  />
                ))}
              </AnimatePresence>
            )}

            {/* Load more / sentinel */}
            {!loading && !showEmpty && hasMore && (
              <div ref={sentinelRef} className="flex justify-center py-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="gap-1.5 text-muted-foreground"
                >
                  {loadingMore ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Loading…
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      Load more ({totalCount - visibleCount} remaining)
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* End-of-list hint */}
            {!loading && !showEmpty && !hasMore && totalCount > 0 && (
              <div className="py-5 text-center text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCheck className="h-3.5 w-3.5 text-primary" />
                  That's everything — you're all caught up.
                </span>
              </div>
            )}

            {/* Skeleton rows during "load more" */}
            {loadingMore && (
              <div className="divide-y divide-border/60 border-t border-border/60">
                {Array.from({ length: 3 }).map((_, i) => (
                  <NotifSkeletonRow key={`more-${i}`} />
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <PreferencesSheet open={prefsOpen} onOpenChange={setPrefsOpen} />
    </div>
  )
}

export default NotificationsView
