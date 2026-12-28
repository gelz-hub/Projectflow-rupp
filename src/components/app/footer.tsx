'use client'

import * as React from 'react'
import { useAppStore, homeViewForRole, type ViewId } from '@/lib/store'
import { Logo } from '@/components/blocks'

export function Footer() {
  const { navigate, user } = useAppStore()
  const links: { label: string; view: ViewId }[] = [
    { label: 'Features', view: 'features' },
    { label: 'Events', view: 'events' },
    { label: 'FAQ', view: 'faq' },
    user ? { label: 'Dashboard', view: homeViewForRole(user.role) } : { label: 'Sign in', view: 'login' },
  ]
  return (
    <footer className="mt-auto bg-primary text-primary-foreground [&_:focus-visible]:outline-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-10 lg:flex-row lg:items-center lg:justify-between lg:px-[72px] lg:py-14">
        <button onClick={() => navigate('landing')} className="flex min-h-11 items-center gap-3" aria-label="ProjectFlow, home">
          <Logo tone="white" />
          <span className="display-xs">ProjectFlow</span>
        </button>
        <p>Royal University of Phnom Penh</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          {links.map((l) => (
            <button key={l.label} onClick={() => navigate(l.view)} className="min-h-11 text-[17px] font-semibold hover:underline">
              {l.label}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  )
}
