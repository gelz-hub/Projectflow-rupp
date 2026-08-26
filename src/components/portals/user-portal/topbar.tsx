'use client'

import * as React from 'react'
import { Menu, Search, ChevronLeft, LogOut } from 'lucide-react'
import { useAppStore, ROLE_COLORS } from '@/lib/store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ThemeToggle } from '@/components/portals/shared/theme-toggle'
import { NotificationBell } from '@/components/portals/shared/notification-bell'

export function UserPortalTopbar() {
  const { setCommandOpen, setSidebarOpen, user, navigate, back, canGoBack } = useAppStore()
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-30 h-16 flex items-center gap-2 px-3 sm:px-4 transition-colors duration-200 ease-out',
        scrolled ? 'liquid-glass border-b border-border/40' : 'bg-transparent border-transparent'
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden h-9 w-9 shrink-0"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {canGoBack && (
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={() => back()} title="Back">
          <ChevronLeft className="h-5 w-5" />
        </Button>
      )}

      <button
        onClick={() => setCommandOpen(true)}
        className="group flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-muted/40 hover:bg-muted text-sm text-muted-foreground transition-colors flex-1 max-w-md min-w-0"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="flex-1 text-left truncate">Search…</span>
        <kbd className="hidden lg:inline-flex items-center gap-0.5 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono shrink-0">⌘K</kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5 shrink-0">
        {user ? (
          <>
            <Badge className={'hidden sm:inline-flex ' + (ROLE_COLORS[user.role] || 'bg-muted')}>
              {user.role.toLowerCase()}
            </Badge>
            <Avatar className="h-9 w-9 ring-2 ring-background cursor-pointer shrink-0" onClick={() => navigate('student-profile', { id: user.id })}>
              <AvatarImage src={user.avatar} />
              <AvatarFallback>{user.name[0]}</AvatarFallback>
            </Avatar>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={() => navigate('login')}>
            <LogOut className="h-3.5 w-3.5 mr-1 rotate-180" /> Sign in
          </Button>
        )}
        <ThemeToggle />
        <NotificationBell />
      </div>
    </header>
  )
}
