'use client'

import * as React from 'react'
import { ShieldCheck } from 'lucide-react'
import { useAppStore, canAccess, type ViewId } from '@/lib/store'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { PortalLogo } from '@/components/portals/shared/portal-logo'
import { SidebarUserFooter } from '@/components/portals/shared/sidebar-user-footer'
import { ADMIN_PORTAL_NAV, type AdminNavItem } from './nav-items'

/**
 * Admin Portal sidebar — Admin only. Deliberately denser and
 * flatter than the User Portal sidebar (no favourites/collapsible groups):
 * a management console, not a personal workspace. Same design tokens/CSS
 * variables as the rest of the app, per "keep the current design language."
 */
export function AdminPortalSidebar() {
  const { view, params, navigate, sidebarOpen, setSidebarOpen, user } = useAppStore()
  const [collapsed, setCollapsed] = React.useState(false)

  const role = user?.role ?? null
  const items = ADMIN_PORTAL_NAV.filter((i) => canAccess(role, i.id))

  const go = (item: AdminNavItem) => {
    navigate(item.id, item.params)
    setSidebarOpen(false)
  }

  const isActive = (item: AdminNavItem) =>
    view === item.id && (item.params?.tab ? params.tab === item.params.tab : !params.tab)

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
          'fixed md:sticky top-0 z-50 md:z-30 h-screen shrink-0 bg-sidebar border-r border-sidebar-border transition-all duration-200 ease-out',
          collapsed ? 'w-[68px]' : 'w-[248px]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        <div className="flex h-16 items-center gap-2 px-3 sm:px-4 border-b border-sidebar-border">
          <PortalLogo
            title="ProjectFlow Admin"
            subtitle="Management Console"
            icon={<ShieldCheck className="h-4 w-4" />}
            iconClassName="bg-gradient-to-br from-destructive to-accent"
            onClick={() => navigate('admin')}
            collapsed={collapsed}
          />
        </div>

        {!collapsed && (
          <div className="px-3 pt-3">
            <Badge className="bg-destructive/15 text-destructive w-full justify-center py-1 text-[10px] tracking-wider uppercase">
              Admin Portal
            </Badge>
          </div>
        )}

        <ScrollArea className="h-[calc(100vh-4rem-64px-3rem)]">
          <div className="p-3 space-y-1">
            {items.map((item) => (
              <button
                key={item.label}
                onClick={() => go(item)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors relative',
                  isActive(item)
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
                )}
              >
                {isActive(item) && (
                  <span className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-destructive" />
                )}
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            ))}
          </div>
        </ScrollArea>

        <div className="absolute bottom-0 left-0 right-0 border-t border-sidebar-border bg-sidebar/80 backdrop-blur">
          <SidebarUserFooter collapsed={collapsed} onToggleCollapsed={() => setCollapsed((v) => !v)} homeView={'admin' as ViewId} />
        </div>
      </aside>
    </>
  )
}
