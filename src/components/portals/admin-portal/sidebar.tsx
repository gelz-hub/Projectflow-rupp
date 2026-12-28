'use client'

import * as React from 'react'
import { useAppStore, canAccess } from '@/lib/store'
import { PortalSidebar } from '@/components/portals/shared/portal-frame'
import { ADMIN_PORTAL_NAV } from './nav-items'

/** Admin menu: one flat list, some rows open a tab of the admin screen. */
export function AdminPortalSidebar() {
  const { view, params, navigate, setSidebarOpen, user } = useAppStore()

  return (
    <PortalSidebar
      homeView="admin"
      onBrand={() => navigate('admin')}
      primary={ADMIN_PORTAL_NAV.filter((i) => canAccess(user?.role ?? null, i.id)).map((item) => ({
        key: item.label,
        label: item.label,
        icon: item.icon,
        active: view === item.id && (item.params?.tab ? params.tab === item.params.tab : !params.tab),
        onSelect: () => {
          navigate(item.id, item.params)
          setSidebarOpen(false)
        },
      }))}
    />
  )
}
