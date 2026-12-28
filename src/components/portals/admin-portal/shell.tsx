'use client'

import * as React from 'react'
import { PortalFrame, PortalTopbar } from '@/components/portals/shared/portal-frame'
import { AdminPortalSidebar } from './sidebar'

/** The Admin portal around whichever view is active. */
export function AdminPortalShell({ children }: { children: React.ReactNode }) {
  return (
    <PortalFrame sidebar={<AdminPortalSidebar />} topbar={<PortalTopbar searchLabel="Search people, projects, proposals" />}>
      {children}
    </PortalFrame>
  )
}
