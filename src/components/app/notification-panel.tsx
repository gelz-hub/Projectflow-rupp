'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { Loading } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { NotificationRow, notificationTarget, useNotifications } from '@/components/views/notifications'

/** The bell's side panel: the newest notifications. */
export function NotificationPanel() {
  const { notifPanelOpen, setNotifPanelOpen, navigate } = useAppStore()
  const { items, unread, loading, markRead, markAllRead } = useNotifications(notifPanelOpen)

  return (
    <Sheet open={notifPanelOpen} onOpenChange={setNotifPanelOpen}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b-3 border-foreground bg-accent p-6 pr-16 text-accent-foreground">
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>{unread === 0 ? 'You have read everything' : `${unread} new`}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6">
          {loading ? (
            <Loading className="py-6" />
          ) : items.length === 0 ? (
            <p className="py-6 text-[17px]">Decisions, deadlines and messages for you appear here.</p>
          ) : (
            <ul className="divide-y-3 divide-foreground">
              {items.slice(0, 15).map((n) => (
                <NotificationRow
                  key={n.id}
                  n={n}
                  onOpen={() => {
                    if (!n.read) markRead(n.id)
                    const target = notificationTarget(n.link)
                    if (target) {
                      setNotifPanelOpen(false)
                      navigate(target.view)
                    }
                  }}
                />
              ))}
            </ul>
          )}
        </div>
        <SheetFooter className="flex-row border-t-3 border-foreground p-6">
          <Button className="flex-1" onClick={() => { setNotifPanelOpen(false); navigate('notifications') }}>See all</Button>
          <Button className="flex-1" variant="outline" disabled={unread === 0} onClick={markAllRead}>Mark all as read</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
