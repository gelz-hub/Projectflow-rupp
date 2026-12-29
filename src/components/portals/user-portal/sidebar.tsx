'use client'

import * as React from 'react'
import { Star } from 'lucide-react'
import { useAppStore, canAccess } from '@/lib/store'
import { useHasGallery } from '@/hooks/use-has-gallery'
import { useUnreadNotifications } from '@/hooks/use-unread-notifications'
import { PortalSidebar, type FrameNavItem } from '@/components/portals/shared/portal-frame'
import { cn } from '@/lib/utils'
import { userPortalPrimaryNav, userPortalMoreNav, type PortalNavItem } from './nav-items'

/** Menu shared by the Student and Supervisor portal, filtered by role. */
export function UserPortalSidebar() {
  const { view, params, navigate, setSidebarOpen, favourites, toggleFavourite, user } = useAppStore()
  const unread = useUnreadNotifications()
  const hasGallery = useHasGallery()

  const role = user?.role ?? null
  const primary = userPortalPrimaryNav(role).filter((i) => canAccess(role, i.id))
  const more = userPortalMoreNav(role).filter((i) => canAccess(role, i.id) && (i.id !== 'gallery' || hasGallery))

  const toRow = (item: PortalNavItem): FrameNavItem => {
    const starred = favourites.includes(item.id)
    return {
      key: item.id,
      label: item.label,
      icon: item.icon,
      active: item.ownProfile ? view === item.id && params.id === user?.id : view === item.id,
      count: item.id === 'notifications' ? unread : undefined,
      onSelect: () => {
        navigate(item.id, item.ownProfile && user ? { id: user.id } : undefined)
        setSidebarOpen(false)
      },
      trailing: (
        <button
          onClick={() => toggleFavourite(item.id)}
          aria-label={starred ? `Remove ${item.label} from favourites` : `Add ${item.label} to favourites`}
          aria-pressed={starred}
          className={cn('hidden w-9 place-items-center focus-visible:grid', starred ? 'grid' : 'group-hover:grid')}
        >
          <Star className={cn('size-4', starred && 'fill-current')} />
        </button>
      ),
    }
  }

  const starredItems = favourites
    .map((id) => [...primary, ...more].find((n) => n.id === id))
    .filter((i): i is PortalNavItem => !!i)

  return (
    <PortalSidebar
      favourites={starredItems.map(toRow)}
      primary={primary.map(toRow)}
      more={more.map(toRow)}
      homeView="dashboard"
      onBrand={() => navigate('dashboard')}
    />
  )
}
