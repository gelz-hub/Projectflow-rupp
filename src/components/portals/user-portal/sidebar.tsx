'use client'

import * as React from 'react'
import { Star, ChevronDown } from 'lucide-react'
import { useAppStore, canAccess, type ViewId } from '@/lib/store'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { PortalLogo } from '@/components/portals/shared/portal-logo'
import { SidebarUserFooter } from '@/components/portals/shared/sidebar-user-footer'
import { userPortalPrimaryNav, userPortalMoreNav, type PortalNavItem } from './nav-items'

function NavButton({
  item,
  active,
  collapsed,
  onClick,
  favourite,
  onToggleFavourite,
}: {
  item: PortalNavItem
  active: boolean
  collapsed: boolean
  onClick: () => void
  favourite: boolean
  onToggleFavourite: () => void
}) {
  const Icon = item.icon
  return (
    <button
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      className={cn(
        'group w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors relative',
        active
          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
          : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
      )}
    >
      {active && <span className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-primary" />}
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && (
        <Star
          className={cn(
            'h-3 w-3 ml-auto transition-opacity',
            favourite ? 'fill-accent text-accent opacity-100' : 'opacity-0 group-hover:opacity-50'
          )}
          onClick={(e) => { e.stopPropagation(); onToggleFavourite() }}
        />
      )}
    </button>
  )
}

/** Sidebar shared by the Student and Supervisor portal — same chrome, role-filtered menu. */
export function UserPortalSidebar() {
  const { view, params, navigate, sidebarOpen, setSidebarOpen, favourites, toggleFavourite, user } = useAppStore()
  const [collapsed, setCollapsed] = React.useState(false)
  const [moreOpen, setMoreOpen] = React.useState(false)

  const role = user?.role ?? null
  const primary = userPortalPrimaryNav(role).filter((i) => canAccess(role, i.id))
  const more = userPortalMoreNav(role).filter((i) => canAccess(role, i.id))

  const go = (item: PortalNavItem) => {
    navigate(item.id, item.ownProfile && user ? { id: user.id } : undefined)
    setSidebarOpen(false)
  }

  const isActive = (item: PortalNavItem) =>
    item.ownProfile ? view === item.id && params.id === user?.id : view === item.id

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
            title="RUPP ProjectFlow"
            subtitle="Royal Univ. of Phnom Penh"
            icon={<img src="/projectflow-logo.png" alt="ProjectFlow" className="h-full w-full object-cover" />}
            iconClassName="overflow-hidden"
            onClick={() => navigate('landing')}
            collapsed={collapsed}
          />
        </div>

        <ScrollArea className="h-[calc(100vh-4rem-64px)]">
          <div className="p-3 space-y-1">
            {!collapsed && favourites.length > 0 && (
              <>
                <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Star className="h-3 w-3" /> Favourites
                </div>
                {favourites
                  .map((fid) => [...primary, ...more].find((n) => n.id === fid))
                  .filter((i): i is PortalNavItem => !!i)
                  .map((item) => (
                    <NavButton
                      key={item.id}
                      item={item}
                      active={isActive(item)}
                      collapsed={collapsed}
                      onClick={() => go(item)}
                      favourite
                      onToggleFavourite={() => toggleFavourite(item.id)}
                    />
                  ))}
                <Separator className="my-2" />
              </>
            )}

            <div className="space-y-1">
              {primary.map((item) => (
                <NavButton
                  key={item.id}
                  item={item}
                  active={isActive(item)}
                  collapsed={collapsed}
                  onClick={() => go(item)}
                  favourite={favourites.includes(item.id)}
                  onToggleFavourite={() => toggleFavourite(item.id)}
                />
              ))}
            </div>

            {more.length > 0 && (
              <div className="pt-2">
                {!collapsed ? (
                  <button
                    onClick={() => setMoreOpen((v) => !v)}
                    className="w-full flex items-center gap-1 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                  >
                    More <ChevronDown className={cn('h-3 w-3 transition-transform', moreOpen && 'rotate-180')} />
                  </button>
                ) : (
                  <Separator className="my-2" />
                )}
                {(collapsed || moreOpen) && (
                  <div className="space-y-1">
                    {more.map((item) => (
                      <NavButton
                        key={item.id}
                        item={item}
                        active={isActive(item)}
                        collapsed={collapsed}
                        onClick={() => go(item)}
                        favourite={favourites.includes(item.id)}
                        onToggleFavourite={() => toggleFavourite(item.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="absolute bottom-0 left-0 right-0 border-t border-sidebar-border bg-sidebar/80 backdrop-blur">
          <SidebarUserFooter collapsed={collapsed} onToggleCollapsed={() => setCollapsed((v) => !v)} homeView={'dashboard' as ViewId} />
        </div>
      </aside>
    </>
  )
}
