'use client'

import * as React from 'react'
import { PortalFrame, PortalTopbar } from '@/components/portals/shared/portal-frame'
import { UserPortalSidebar } from './sidebar'

/** The Student and Supervisor portal around whichever view is active. */
export function UserPortalShell({ children }: { children: React.ReactNode }) {
  return (
    <PortalFrame sidebar={<UserPortalSidebar />} topbar={<PortalTopbar searchLabel="Search projects, people, meetings" />}>
      {children}
    </PortalFrame>
  )
}
