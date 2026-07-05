'use client'

import * as React from 'react'
import {
  Sparkles, ArrowRight, Search, Menu, X, Sun, Moon, Monitor, LayoutDashboard,
} from 'lucide-react'
import { useAppStore, type ViewId } from '@/lib/store'
import { useTheme } from 'next-themes'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Footer } from '@/components/app/footer'
import { cn } from '@/lib/utils'

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="h-9 w-9" />
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="h-9 w-9 grid place-items-center rounded-lg saas-text-2 hover:saas-text hover:bg-[var(--saas-border)]/30 transition-colors">
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : theme === 'system' ? <Monitor className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')}><Sun className="h-4 w-4 mr-2" /> Light</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}><Moon className="h-4 w-4 mr-2" /> Dark</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}><Monitor className="h-4 w-4 mr-2" /> System</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const NAV_LINKS: { label: string; view: ViewId }[] = [
  { label: 'Features', view: 'features' },
  { label: 'News', view: 'news' },
  { label: 'Events', view: 'events' },
  { label: 'Faculties', view: 'departments' },
  { label: 'FAQ', view: 'faq' },
]

export function MarketingNav() {
  const { navigate, setCommandOpen, view, user } = useAppStore()
  const [mobileOpen, setMobileOpen] = React.useState(false)

  const go = (v: ViewId) => { setMobileOpen(false); navigate(v) }

  return (
    <header className="saas-nav sticky top-0 z-40">
      <div className="max-w-6xl mx-auto h-16 flex items-center gap-2 sm:gap-3 px-4 sm:px-6">
        {/* Logo */}
        <button onClick={() => go('landing')} className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#10B981] to-[#F59E0B] shrink-0">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="font-bold text-sm tracking-tight saas-text truncate" style={{ fontFamily: 'var(--font-inter)' }}>ProjectFlow</div>
            <div className="text-[10px] saas-text-2 truncate hidden sm:block">Royal University of Phnom Penh</div>
          </div>
        </button>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-0.5 ml-4 shrink-0">
          {NAV_LINKS.map((l) => (
            <button
              key={l.label}
              onClick={() => go(l.view)}
              className={cn(
                'px-3 py-1.5 text-sm rounded-lg transition-colors whitespace-nowrap',
                view === l.view ? 'saas-text font-medium bg-[var(--saas-border)]/30' : 'saas-text-2 hover:saas-text hover:bg-[var(--saas-border)]/20'
              )}
              style={{ fontFamily: 'var(--font-inter)' }}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Right actions */}
        <div className="ml-auto flex items-center gap-1 sm:gap-1.5 shrink-0 min-w-0">
          <button
            onClick={() => setCommandOpen(true)}
            className="hidden lg:flex items-center gap-2 h-9 px-3 rounded-lg border border-[var(--saas-border)] saas-text-2 hover:saas-text text-sm transition-colors shrink-0"
            style={{ fontFamily: 'var(--font-inter)' }}
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <kbd className="text-[10px] font-mono border border-[var(--saas-border)] rounded px-1">⌘K</kbd>
          </button>
          <ThemeToggle />
          {user ? (
            <>
              {/* Desktop / tablet: full Dashboard button with label + arrow */}
              <button
                onClick={() => go('dashboard')}
                className="hidden sm:inline-flex btn-saas-primary items-center gap-1.5 shrink-0"
                style={{ fontFamily: 'var(--font-inter)' }}
                title="Go to dashboard"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5 btn-arrow" />
              </button>
              {/* Mobile: compact icon-only pill — fits crowded small screens */}
              <button
                onClick={() => go('dashboard')}
                className="sm:hidden grid place-items-center h-9 w-9 rounded-full shrink-0 bg-[var(--saas-emerald)] text-white shadow-[0_1px_3px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 transition-transform"
                style={{ fontFamily: 'var(--font-inter)' }}
                aria-label="Go to dashboard"
                title="Dashboard"
              >
                <LayoutDashboard className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <button onClick={() => go('login')} className="hidden md:block text-sm saas-text-2 hover:saas-text px-3 py-2 transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>
                Sign in
              </button>
              {/* Desktop: full "Get started" */}
              <button
                onClick={() => go('login')}
                className="hidden sm:inline-flex btn-saas-primary items-center gap-1.5 shrink-0"
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                <span>Get started</span>
                <ArrowRight className="h-3.5 w-3.5 btn-arrow" />
              </button>
              {/* Mobile: compact "Start" pill — short label, less width */}
              <button
                onClick={() => go('login')}
                className="sm:hidden inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.8125rem] font-semibold shrink-0 bg-[var(--saas-emerald)] text-white shadow-[0_1px_3px_rgba(16,185,129,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-transform"
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                <span>Start</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </>
          )}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden h-9 w-9 grid place-items-center rounded-lg saas-text-2 hover:saas-text hover:bg-[var(--saas-border)]/30 transition-colors shrink-0"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--saas-border)] px-4 py-2 space-y-0.5">
          {user && (
            <button
              onClick={() => go('dashboard')}
              className="flex items-center gap-2.5 w-full text-left px-3 py-2.5 text-sm font-medium saas-text-emerald hover:bg-[var(--saas-border)]/20 rounded-lg transition-colors"
              style={{ fontFamily: 'var(--font-inter)' }}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>
          )}
          {NAV_LINKS.map((l) => (
            <button
              key={l.label}
              onClick={() => go(l.view)}
              className="block w-full text-left px-3 py-2 text-sm saas-text-2 hover:saas-text hover:bg-[var(--saas-border)]/20 rounded-lg transition-colors"
              style={{ fontFamily: 'var(--font-inter)' }}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </header>
  )
}

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="saas-bg min-h-screen flex flex-col" style={{ fontFamily: 'var(--font-inter)' }}>
      <MarketingNav />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
