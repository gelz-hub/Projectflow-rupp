'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore, type ViewId } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import { shortWhen } from '@/lib/dates'
import { BlockTabs, Empty, Loading, PageBody, PageHeader } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

export interface Notif {
  id: string
  actorName: string
  message: string
  type: string
  priority: string
  read: boolean
  link: string | null
  createdAt: string
}

const PAGE_SIZE = 20

/** Screens a notification may open, with the word on its button. */
const LINKS: Partial<Record<ViewId, string>> = {
  proposals: 'Open proposal',
  'my-projects': 'Open project',
  projects: 'Open projects',
  'review-queue': 'Review',
  reports: 'Open reports',
  meetings: 'See meeting',
  calendar: 'Open calendar',
  messages: 'Read',
  news: 'Read news',
  analytics: 'Open',
}

export function notificationTarget(link: string | null): { view: ViewId; label: string } | null {
  const view = (link ?? '').replace(/^\/+/, '').split(/[?/]/)[0] as ViewId
  const label = LINKS[view]
  return label ? { view, label } : null
}

/** The signed-in person's notifications and what can be done with them. */
export function useNotifications(enabled = true) {
  const { user } = useAppStore()
  const { data, loading, refetch, setData } = useFetch<{ items: Notif[]; unreadCount: number }>(
    enabled && user ? '/api/notifications?filter=ALL' : null,
    [enabled, user?.id]
  )

  const send = async (body: { id?: string; action: string }, failed: string) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, userId: user?.id }),
      })
      if (!res.ok) throw new Error()
    } catch {
      toast.error(failed)
      refetch()
    }
  }
  const update = (change: (items: Notif[]) => Notif[]) =>
    setData((d) => {
      if (!d) return d
      const items = change(d.items)
      return { items, unreadCount: items.filter((n) => !n.read).length }
    })

  return {
    items: data?.items ?? [],
    unread: data?.unreadCount ?? 0,
    loading: loading && !data,
    refetch,
    markRead: (id: string) => {
      update((items) => items.map((n) => (n.id === id ? { ...n, read: true } : n)))
      return send({ id, action: 'READ' }, 'Could not mark it as read')
    },
    markAllRead: () => {
      update((items) => items.map((n) => ({ ...n, read: true })))
      return send({ action: 'READ_ALL' }, 'Could not mark them as read')
    },
    remove: (id: string) => {
      update((items) => items.filter((n) => n.id !== id))
      return send({ id, action: 'ARCHIVE' }, 'Could not remove it')
    },
    clear: () => {
      update(() => [])
      return send({ action: 'CLEAR_ALL' }, 'Could not clear them')
    },
  }
}

/** Green square = new, white square = already read. */
export function NotificationRow({ n, onOpen, onRemove }: { n: Notif; onOpen: () => void; onRemove?: () => void }) {
  const target = notificationTarget(n.link)
  return (
    <li className="flex items-start gap-4 py-4">
      <span aria-hidden className={cn('mt-1 size-4 shrink-0 border-3 border-foreground', n.read ? 'bg-background' : 'bg-accent')} />
      <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-[17px] leading-[1.45] break-words">
            {!n.read && <span className="sr-only">New: </span>}
            <span className="font-bold">{n.actorName}</span> {n.message}
          </p>
          <p className="text-[15px]">
            {shortWhen(n.createdAt)}
            {n.priority === 'URGENT' && <strong>, urgent</strong>}
            {n.priority === 'IMPORTANT' && <strong>, important</strong>}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-4">
          {onRemove && <button type="button" className="link min-h-11" onClick={onRemove}>Remove</button>}
          {target ? (
            <Button variant="outline" size="sm" onClick={onOpen}>{target.label}</Button>
          ) : (
            !n.read && <Button variant="outline" size="sm" onClick={onOpen}>Mark as read</Button>
          )}
        </div>
      </div>
    </li>
  )
}

/* ---------- Preferences, also opened from Settings ---------- */

interface Prefs { email: boolean; push: boolean; inApp: boolean; categories: Record<string, boolean> }

const CATEGORIES = [
  { id: 'MENTION', label: 'Somebody mentions you' },
  { id: 'ASSIGNMENT', label: 'You are added to a project' },
  { id: 'COMMENT', label: 'Comments' },
  { id: 'APPROVAL', label: 'Decisions on proposals and reports' },
  { id: 'DEADLINE', label: 'Deadlines' },
  { id: 'SYSTEM', label: 'News about ProjectFlow' },
]
const CHANNELS = [
  { id: 'inApp', label: 'Inside ProjectFlow' },
  { id: 'email', label: 'By email' },
  { id: 'push', label: 'On your phone' },
] as const

const DEFAULT_PREFS: Prefs = { email: true, push: true, inApp: true, categories: Object.fromEntries(CATEGORIES.map((c) => [c.id, true])) }

function PrefRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-2">
      <Label htmlFor={id}>{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export function PreferencesSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [prefs, setPrefs] = React.useState<Prefs>(() => {
    if (typeof window === 'undefined') return DEFAULT_PREFS
    try {
      return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem('rupp-notif-prefs') || '{}') }
    } catch {
      return DEFAULT_PREFS
    }
  })

  const save = () => {
    try {
      localStorage.setItem('rupp-notif-prefs', JSON.stringify(prefs))
      toast.success('Saved on this device')
    } catch {
      toast.error('Could not save your choices')
    }
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b-3 border-foreground p-6 pr-16">
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>Choose what you hear about and where.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-6">
          <section>
            <h3 className="display-xs mb-2">Where</h3>
            <div className="divide-y-3 divide-foreground border-y-3 border-foreground">
              {CHANNELS.map((c) => (
                <PrefRow key={c.id} id={`pref-${c.id}`} label={c.label} checked={prefs[c.id]} onChange={(v) => setPrefs((p) => ({ ...p, [c.id]: v }))} />
              ))}
            </div>
          </section>
          <section>
            <h3 className="display-xs mb-2">About what</h3>
            <div className="divide-y-3 divide-foreground border-y-3 border-foreground">
              {CATEGORIES.map((c) => (
                <PrefRow
                  key={c.id}
                  id={`pref-${c.id}`}
                  label={c.label}
                  checked={prefs.categories[c.id]}
                  onChange={(v) => setPrefs((p) => ({ ...p, categories: { ...p.categories, [c.id]: v } }))}
                />
              ))}
            </div>
          </section>
        </div>
        <SheetFooter className="flex-row border-t-3 border-foreground p-6">
          <Button className="flex-1" onClick={save}>Save</Button>
          <Button className="flex-1" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/* ---------- Screen ---------- */

type Filter = 'ALL' | 'DEADLINES' | 'PROPOSALS' | 'MESSAGES'

const FILTER_TYPES: Record<Exclude<Filter, 'ALL'>, string[]> = {
  DEADLINES: ['DEADLINE'],
  PROPOSALS: ['APPROVAL', 'ASSIGNMENT'],
  MESSAGES: ['MENTION', 'COMMENT'],
}

export function NotificationsView() {
  const { navigate } = useAppStore()
  const { items, unread, loading, refetch, markRead, markAllRead, remove, clear } = useNotifications()
  const [filter, setFilter] = React.useState<Filter>('ALL')
  const [visible, setVisible] = React.useState(PAGE_SIZE)
  const [prefsOpen, setPrefsOpen] = React.useState(false)

  React.useEffect(() => {
    const timer = setInterval(refetch, 30_000)
    return () => clearInterval(timer)
  }, [refetch])

  const shown = filter === 'ALL' ? items : items.filter((n) => FILTER_TYPES[filter].includes(n.type))

  const open = (n: Notif) => {
    if (!n.read) markRead(n.id)
    const target = notificationTarget(n.link)
    if (target) navigate(target.view)
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={loading ? undefined : unread === 0 ? 'You have read everything' : `${unread} new`}
        actions={
          <>
            <Button variant="outline" onClick={() => setPrefsOpen(true)}>Choose notifications</Button>
            <Button variant="outline" onClick={markAllRead} disabled={unread === 0}>Mark all as read</Button>
          </>
        }
      />
      <PageBody>
        <BlockTabs
          label="Show notifications"
          value={filter}
          onChange={(v) => { setFilter(v); setVisible(PAGE_SIZE) }}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'DEADLINES', label: 'Deadlines' },
            { value: 'PROPOSALS', label: 'Proposals and projects' },
            { value: 'MESSAGES', label: 'Messages' },
          ]}
        />
        {loading ? (
          <Loading rows={5} />
        ) : shown.length === 0 ? (
          <Empty title="Nothing here" description="Decisions, deadlines and messages for you appear here." />
        ) : (
          <ul className="divide-y-3 divide-foreground border-y-3 border-foreground">
            {shown.slice(0, visible).map((n) => (
              <NotificationRow key={n.id} n={n} onOpen={() => open(n)} onRemove={() => remove(n.id)} />
            ))}
          </ul>
        )}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-5">
            {shown.length > visible && <Button variant="outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>Show more</Button>}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="link min-h-11">Clear all</button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear all notifications?</AlertDialogTitle>
                  <AlertDialogDescription>This deletes them for good. You cannot undo it.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep them</AlertDialogCancel>
                  <AlertDialogAction onClick={clear}>Clear all</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </PageBody>
      <PreferencesSheet open={prefsOpen} onOpenChange={setPrefsOpen} />
    </>
  )
}
