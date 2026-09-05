'use client'

import * as React from 'react'
import { Bell } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'

/** Shared notification bell (unread badge + opens the notification panel), used by both portals. */
export function NotificationBell() {
  const { setNotifPanelOpen, user } = useAppStore()
  const [unread, setUnread] = React.useState(0)
  React.useEffect(() => {
    if (!user?.id) return
    const load = () =>
      fetch(`/api/notifications?filter=UNREAD&userId=${user.id}`)
        .then((r) => r.json())
        .then((d) => setUnread(d.unreadCount || 0))
        .catch(() => {})
    load()
    // Keep the badge live without a socket — cheap poll every 30s, and again
    // whenever the tab regains focus.
    const t = setInterval(load, 30_000)
    window.addEventListener('focus', load)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', load)
    }
  }, [user?.id])
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-9 w-9 rounded-lg relative"
      onClick={() => setNotifPanelOpen(true)}
    >
      <Bell className="h-4 w-4" />
      {unread > 0 && (
        <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold grid place-items-center">
          {unread}
        </span>
      )}
    </Button>
  )
}
