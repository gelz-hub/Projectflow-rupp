'use client'

import * as React from 'react'
import {
  Home, LayoutDashboard, Newspaper, Images, Building2, GraduationCap,
  FolderKanban, BarChart3, CalendarDays, Video, Bell, Search, Settings,
  ChevronLeft, ChevronRight, Sparkles, Star, Menu, Moon, Sun, Monitor,
} from 'lucide-react'
import { useAppStore, type ViewId } from '@/lib/store'
import { NAV_ITEMS, NAV_GROUPS } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { useTheme } from 'next-themes'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Home, LayoutDashboard, Newspaper, Images, Building2, GraduationCap,
  FolderKanban, BarChart3, CalendarDays, Video, Bell,
}

export function Sidebar() {
  const { view, navigate, sidebarOpen, setSidebarOpen, favourites, toggleFavourite } = useAppStore()
  const [collapsed, setCollapsed] = React.useState(false)

  const go = (id: ViewId) => {
    navigate(id)
    setSidebarOpen(false)
  }

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed md:sticky top-0 z-50 md:z-30 h-screen shrink-0 bg-sidebar border-r border-sidebar-border transition-all duration-300',
          collapsed ? 'w-[68px]' : 'w-[248px]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        <div className="flex h-16 items-center gap-2 px-4 border-b border-sidebar-border">
          <button
            onClick={() => go('landing')}
            className="flex items-center gap-2 flex-1 min-w-0"
          >
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-bold text-sm tracking-tight truncate">UniCollab</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Platform</div>
              </div>
            )}
          </button>
        </div>

        <ScrollArea className="h-[calc(100vh-4rem-64px)]">
          <div className="p-3 space-y-1">
            {!collapsed && favourites.length > 0 && (
              <>
                <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Star className="h-3 w-3" /> Favourites
                </div>
                {favourites.map((fid) => {
                  const item = NAV_ITEMS.find((n) => n.id === fid)
                  if (!item) return null
                  const Icon = ICONS[item.icon] ?? Home
                  return (
                    <button
                      key={fid}
                      onClick={() => go(item.id)}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors',
                        view === item.id
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  )
                })}
                <Separator className="my-2" />
              </>
            )}

            {NAV_GROUPS.map((group) => {
              const items = NAV_ITEMS.filter((n) => n.group === group.id)
              if (!items.length) return null
              return (
                <div key={group.id} className="space-y-1">
                  {!collapsed && (
                    <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.label}
                    </div>
                  )}
                  {items.map((item) => {
                    const Icon = ICONS[item.icon] ?? Home
                    const active = view === item.id
                    return (
                      <button
                        key={item.id}
                        onClick={() => go(item.id)}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          'group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors relative',
                          active
                            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                            : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
                        )}
                      >
                        {active && (
                          <span className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-primary" />
                        )}
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && (
                          <Star
                            className={cn(
                              'h-3 w-3 ml-auto transition-opacity',
                              favourites.includes(item.id)
                                ? 'fill-accent text-accent opacity-100'
                                : 'opacity-0 group-hover:opacity-50'
                            )}
                            onClick={(e) => { e.stopPropagation(); toggleFavourite(item.id) }}
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </ScrollArea>

        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-sidebar-border bg-sidebar/80 backdrop-blur h-16">
          <div className="flex items-center justify-between h-full">
            {!collapsed ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground min-w-0">
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-primary to-accent shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-foreground truncate">Alex Morgan</div>
                  <div className="truncate">Senior · CS</div>
                </div>
              </div>
            ) : (
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-primary to-accent mx-auto" />
            )}
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:flex h-8 w-8 shrink-0"
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="h-9 w-9" />
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg">
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : theme === 'system' ? <Monitor className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')}><Sun className="h-4 w-4 mr-2" /> Light</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}><Moon className="h-4 w-4 mr-2" /> Dark</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}><Monitor className="h-4 w-4 mr-2" /> System</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function NotificationBell() {
  const { setNotifPanelOpen } = useAppStore()
  const [unread, setUnread] = React.useState(0)
  React.useEffect(() => {
    fetch('/api/notifications?filter=UNREAD')
      .then((r) => r.json())
      .then((d) => setUnread(d.unreadCount || 0))
      .catch(() => {})
  }, [])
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

export function Topbar() {
  const { setCommandOpen, setSidebarOpen, view } = useAppStore()
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'sticky top-0 z-30 h-16 flex items-center gap-3 px-4 border-b transition-all',
        scrolled
          ? 'bg-background/80 backdrop-blur-xl border-border shadow-sm'
          : 'bg-background/40 border-transparent'
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden h-9 w-9"
        onClick={() => setSidebarOpen(true)}
      >
        <Menu className="h-5 w-5" />
      </Button>

      <button
        onClick={() => setCommandOpen(true)}
        className="group flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-muted/40 hover:bg-muted text-sm text-muted-foreground transition-colors min-w-[180px] flex-1 max-w-md"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Search anything…</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono">⌘K</kbd>
      </button>

      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <NotificationBell />
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg">
          <Settings className="h-4 w-4" />
        </Button>
      </div>
    </header>
  )
}
