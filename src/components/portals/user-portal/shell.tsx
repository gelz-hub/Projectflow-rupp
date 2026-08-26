'use client'

import * as React from 'react'
import { Footer } from '@/components/app/footer'
import { UserPortalSidebar } from './sidebar'
import { UserPortalTopbar } from './topbar'

/** The Student/Supervisor portal shell — sidebar + topbar + footer around whichever view is active. */
export function UserPortalShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-background">
      <UserPortalSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <UserPortalTopbar />
        <main className="flex-1 min-w-0">{children}</main>
        <Footer />
      </div>
    </div>
  )
}
