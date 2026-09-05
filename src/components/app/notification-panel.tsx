'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import { Bell, CheckCheck, Trash2, Inbox, AtSign, Cog } from 'lucide-react'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'

interface Notif {
  id: string
  actorName: string
  actorAvatar: string | null
  message: string
  type: string
  priority: string
  read: boolean
  imageUrl: string | null
  createdAt: string
}

const FILTERS = [
  { id: 'ALL', label: 'All', icon: Inbox },
  { id: 'UNREAD', label: 'Unread', icon: Bell },
  { id: 'MENTIONS', label: 'Mentions', icon: AtSign },
  { id: 'SYSTEM', label: 'System', icon: Cog },
] as const

export function NotificationPanel() {
  const { notifPanelOpen, setNotifPanelOpen, navigate, user } = useAppStore()
  const [filter, setFilter] = React.useState<'ALL' | 'UNREAD' | 'MENTIONS' | 'SYSTEM'>('ALL')
  const { data, refetch } = useFetch<{ items: Notif[]; unreadCount: number }>(
    notifPanelOpen ? `/api/notifications?filter=${filter}&userId=${user?.id ?? ''}` : null,
    [filter, notifPanelOpen, user?.id]
  )

  const items = data?.items ?? []

  const action = async (id: string, kind: 'READ' | 'ARCHIVE' | 'DELETE') => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: kind, userId: user?.id }),
    })
    toast.success(kind === 'READ' ? 'Marked as read' : kind === 'DELETE' ? 'Deleted' : 'Archived')
    refetch()
  }

  const actionAll = async (kind: 'READ_ALL' | 'CLEAR_ALL') => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: kind, userId: user?.id }),
    })
    toast.success(kind === 'READ_ALL' ? 'All marked as read' : 'All cleared')
    refetch()
  }

  return (
    <Sheet open={notifPanelOpen} onOpenChange={setNotifPanelOpen}>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="p-4 border-b">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4" /> Notifications
              {data?.unreadCount ? (
                <Badge variant="default" className="ml-1 bg-destructive text-destructive-foreground">{data.unreadCount}</Badge>
              ) : null}
            </SheetTitle>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => actionAll('READ_ALL')}>
                <CheckCheck className="h-3.5 w-3.5 mr-1" /> Read all
              </Button>
            </div>
          </div>
          <div className="flex gap-1 mt-3">
            {FILTERS.map((f) => (
              <Button
                key={f.id}
                size="sm"
                variant={filter === f.id ? 'secondary' : 'ghost'}
                onClick={() => setFilter(f.id)}
                className="h-7 text-xs"
              >
                <f.icon className="h-3 w-3 mr-1" /> {f.label}
              </Button>
            ))}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="divide-y">
            {items.length === 0 && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                You're all caught up.
              </div>
            )}
            {items.map((n) => (
              <div
                key={n.id}
                className={cn(
                  'group p-3 flex gap-3 hover:bg-muted/50 cursor-pointer relative',
                  !n.read && 'bg-primary/5'
                )}
                onClick={() => { action(n.id, 'READ'); setNotifPanelOpen(false); navigate('notifications') }}
              >
                {!n.read && <span className="absolute left-1 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-primary" />}
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarImage src={n.actorAvatar || undefined} />
                  <AvatarFallback>{n.actorName[0]}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="text-sm">
                    <span className="font-semibold">{n.actorName}</span>{' '}
                    <span className="text-muted-foreground">{n.message}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[11px] text-muted-foreground">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </span>
                    {n.priority === 'URGENT' && <Badge variant="destructive" className="text-[9px] px-1 py-0 h-3.5">Urgent</Badge>}
                    {n.priority === 'IMPORTANT' && <Badge variant="default" className="text-[9px] px-1 py-0 h-3.5 bg-warning text-warning-foreground">Important</Badge>}
                  </div>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
                  <button onClick={(e) => { e.stopPropagation(); action(n.id, 'READ') }} className="text-muted-foreground hover:text-foreground">
                    <CheckCheck className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); action(n.id, 'DELETE') }} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="p-3 border-t flex justify-between">
          <Button variant="ghost" size="sm" onClick={() => { setNotifPanelOpen(false); navigate('notifications') }}>
            View all
          </Button>
          <Button variant="ghost" size="sm" onClick={() => actionAll('CLEAR_ALL')}>
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Clear all
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
