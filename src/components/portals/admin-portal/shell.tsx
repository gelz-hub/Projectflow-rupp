'use client'

import * as React from 'react'
import { AdminPortalSidebar } from './sidebar'
import { AdminPortalTopbar } from './topbar'

/**
 * The Admin portal shell. Deliberately omits the marketing-style
 * `<Footer />` used by the User Portal — a management console doesn't need a
 * product/content/resources link footer.
 */
export function AdminPortalShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-background">
      <AdminPortalSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminPortalTopbar />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  )
}
