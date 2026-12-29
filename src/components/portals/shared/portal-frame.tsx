'use client'

import * as React from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, PanelLeftClose } from 'lucide-react'
import { useAppStore, type ViewId } from '@/lib/store'
import { useUnreadNotifications } from '@/hooks/use-unread-notifications'
import { BlockIcon, Logo, initials } from '@/components/blocks'
import { MenuBars } from '@/components/app/marketing-shell'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { SidebarUserFooter } from './sidebar-user-footer'
import { cn } from '@/lib/utils'

/** One row in a portal menu. The parent decides what "active" means. */
export interface FrameNavItem {
  key: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  active: boolean
  count?: number
  onSelect: () => void
  trailing?: React.ReactNode
}

function NavRow({ item, collapsed }: { item: FrameNavItem; collapsed: boolean }) {
  const Icon = item.icon
  return (
    <div className={cn('group flex items-stretch', item.active ? 'bg-primary text-primary-foreground' : 'hover:bg-accent')}>
      <button
        onClick={item.onSelect}
        aria-current={item.active ? 'page' : undefined}
        aria-label={collapsed ? item.label : undefined}
        title={collapsed ? item.label : undefined}
        className={cn(
          'flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 text-left text-[17px] leading-[1.3] font-semibold',
          collapsed && 'justify-center px-0'
        )}
      >
        {collapsed ? <Icon className="size-5" /> : <span className="truncate">{item.label}</span>}
      </button>
      {!collapsed && item.trailing}
      {!collapsed && !!item.count && (
        <span className="my-2 mr-3 grid min-w-7 place-items-center bg-accent px-1 text-[15px] font-bold text-accent-foreground">{item.count}</span>
      )}
    </div>
  )
}

function NavList({ items, collapsed }: { items: FrameNavItem[]; collapsed: boolean }) {
  return (
    <div className="flex flex-col">
      {items.map((i) => <NavRow key={i.key} item={i} collapsed={collapsed} />)}
    </div>
  )
}

/**
 * White side menu with the green brand cell on top and the person at the
 * bottom. On phones it opens under the top bar from the menu button.
 */
export function PortalSidebar({
  favourites = [],
  primary,
  more = [],
  homeView,
  onBrand,
}: {
  favourites?: FrameNavItem[]
  primary: FrameNavItem[]
  more?: FrameNavItem[]
  homeView: ViewId
  onBrand: () => void
}) {
  const { sidebarOpen, setSidebarOpen, view } = useAppStore()
  const [collapsedPref, setCollapsed] = React.useState(false)
  const [moreOpen, setMoreOpen] = React.useState(true)
  const navRef = React.useRef<HTMLElement>(null)
  // The menu scrolls on low screens, so keep the page you are on visible.
  React.useEffect(() => {
    navRef.current?.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' })
  }, [view, sidebarOpen])
  // The phone menu always shows its words.
  const collapsed = collapsedPref && !sidebarOpen

  return (
    <aside
      className={cn(
        'fixed inset-x-0 top-16 bottom-0 z-40 shrink-0 flex-col border-foreground bg-sidebar text-sidebar-foreground md:sticky md:inset-auto md:top-0 md:z-30 md:h-screen md:border-r-3',
        sidebarOpen ? 'flex' : 'hidden md:flex',
        collapsed ? 'md:w-[76px]' : 'md:w-[264px]'
      )}
    >
      <button
        onClick={onBrand}
        aria-label="ProjectFlow, home"
        className={cn('hidden h-[84px] shrink-0 items-center gap-2 border-b-3 border-foreground bg-accent px-4 text-accent-foreground md:flex', collapsed && 'justify-center px-1')}
      >
        <Logo className={collapsed ? 'w-[60px]' : 'w-[73px]'} />
        {!collapsed && <span className="display-xs">ProjectFlow</span>}
      </button>

      <nav ref={navRef} aria-label="Main" className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
        {favourites.length > 0 && !collapsed && (
          <div className="border-b-3 border-foreground px-2 py-3 md:px-3">
            <p className="px-3 pb-1 text-[15px] font-bold">Favourites</p>
            <NavList items={favourites} collapsed={collapsed} />
          </div>
        )}
        <div className="px-2 py-3 md:px-3 md:py-4">
          <NavList items={primary} collapsed={collapsed} />
        </div>
        {more.length > 0 && (
          <div className="border-t-3 border-foreground px-2 py-3 md:px-3">
            {!collapsed && (
              <button
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                className="flex min-h-9 w-full items-center gap-1 px-3 text-left text-[15px] font-bold hover:underline"
              >
                More <ChevronDown className={cn('size-4 transition-transform', moreOpen && 'rotate-180')} />
              </button>
            )}
            {(collapsed || moreOpen) && <NavList items={more} collapsed={collapsed} />}
          </div>
        )}
      </nav>

      <div className="shrink-0 border-t-3 border-foreground">
        <SidebarUserFooter collapsed={collapsed} homeView={homeView} onNavigate={() => setSidebarOpen(false)} />
        <button
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Show the full menu' : 'Make the menu smaller'}
          className={cn('hidden min-h-11 w-full items-center gap-2 border-t-3 border-foreground px-4 text-[15px] font-bold hover:bg-accent md:flex', collapsed && 'justify-center px-0')}
        >
          {collapsed ? <ChevronRight className="size-5" /> : <><PanelLeftClose className="size-5" /> Smaller menu</>}
        </button>
      </div>
    </aside>
  )
}

/** Green bar with search, notifications and the person. */
export function PortalTopbar({ searchLabel }: { searchLabel: string }) {
  const { setCommandOpen, sidebarOpen, setSidebarOpen, setNotifPanelOpen, user, navigate, back, canGoBack } = useAppStore()
  const unread = useUnreadNotifications()

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b-3 border-foreground bg-accent px-5 text-accent-foreground md:h-[84px] md:gap-4 md:px-10">
      <button
        onClick={() => navigate('landing')}
        className="flex min-h-11 min-w-0 items-center gap-2 md:hidden"
        aria-label="ProjectFlow, home"
      >
        <Logo className="w-20" />
        <span className="display hidden text-[17px] min-[430px]:block">ProjectFlow</span>
      </button>

      {canGoBack && (
        <button onClick={() => back()} aria-label="Back" className="hidden size-12 shrink-0 place-items-center border-3 border-foreground bg-background hover:bg-primary hover:text-primary-foreground md:grid">
          <ChevronLeft className="size-6" />
        </button>
      )}
      <button
        onClick={() => setCommandOpen(true)}
        className="hidden h-12 w-full max-w-[420px] min-w-0 items-center gap-3 border-3 border-foreground bg-background px-4 text-left text-[17px] md:flex"
      >
        <BlockIcon name="search" />
        <span className="truncate lg:hidden">Search</span>
        <span className="hidden truncate lg:inline">{searchLabel}</span>
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-1 md:gap-4">
        <button onClick={() => setCommandOpen(true)} aria-label="Search" className="grid size-11 place-items-center md:hidden">
          <BlockIcon name="search" />
        </button>
        <button
          onClick={() => setNotifPanelOpen(true)}
          aria-label={unread > 0 ? `Notifications, ${unread} new` : 'Notifications'}
          className="relative grid size-11 place-items-center"
        >
          <BlockIcon name="bell" />
          {unread > 0 && (
            <span className="absolute top-0 right-0 grid h-[22px] min-w-[22px] place-items-center bg-primary px-1 text-[15px] leading-none font-bold text-primary-foreground">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </button>
        {user && (
          <button onClick={() => navigate('student-profile', { id: user.id })} aria-label="Your profile" className="hidden md:block">
            <Avatar>
              <AvatarImage src={user.avatar || undefined} alt="" />
              <AvatarFallback>{initials(user.name)}</AvatarFallback>
            </Avatar>
          </button>
        )}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={sidebarOpen}
          className="grid size-11 place-items-center md:hidden"
        >
          {sidebarOpen ? <BlockIcon name="close" /> : <MenuBars />}
        </button>
      </div>
    </header>
  )
}

export function PortalFrame({ sidebar, topbar, children }: { sidebar: React.ReactNode; topbar: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        {topbar}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
