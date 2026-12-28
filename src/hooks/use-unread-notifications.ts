'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'

/**
 * Unread notification count. Checked every 30 seconds, when the tab regains
 * focus, and when the notification panel closes.
 */
export function useUnreadNotifications() {
  const { user, notifPanelOpen } = useAppStore()
  const [unread, setUnread] = React.useState(0)
  React.useEffect(() => {
    if (!user?.id || notifPanelOpen) return
    const load = () =>
      fetch(`/api/notifications?filter=UNREAD&userId=${user.id}`)
        .then((r) => r.json())
        .then((d) => setUnread(d.unreadCount || 0))
        .catch(() => {})
    load()
    const t = setInterval(load, 30_000)
    window.addEventListener('focus', load)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', load)
    }
  }, [user?.id, notifPanelOpen])
  return unread
}
