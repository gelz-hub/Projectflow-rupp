'use client'

import * as React from 'react'
import {
  Sparkles, ArrowRight, Search, Menu, X, Sun, Moon, Monitor, ChevronLeft,
} from 'lucide-react'
import { useAppStore, type ViewId } from '@/lib/store'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
        <button className="h-9 w-9 grid place-items-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#2A3441]/40 transition-colors">
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : theme === 'system' ? <Monitor className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-[#161B22] border-[#2A3441]">
        <DropdownMenuItem onClick={() => setTheme('light')} className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#2A3441]/40"><Sun className="h-4 w-4 mr-2" /> Light</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#2A3441]/40"><Moon className="h-4 w-4 mr-2" /> Dark</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} className="text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#2A3441]/40"><Monitor className="h-4 w-4 mr-2" /> System</DropdownMenuItem>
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

  const go = (v: ViewId) => {
    setMobileOpen(false)
    navigate(v)
  }

  return (
    <>
      {/* Noise texture + vignette — fixed overlays */}
      <div className="premium-noise" />
      <div className="premium-vignette" />

      {/* Floating glass navigation */}
      <header className="sticky top-0 z-40 px-3 sm:px-4 pt-4">
        <nav className="premium-nav max-w-6xl mx-auto rounded-2xl">
          <div className="h-14 flex items-center gap-3 px-4 sm:px-5">
            {/* Logo */}
            <button onClick={() => go('landing')} className="flex items-center gap-2.5 shrink-0">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#10B981] to-[#F59E0B] shadow-sm shrink-0">
                <Sparkles className="h-4 w-4 text-[#0B0F14]" />
              </div>
              <div className="leading-tight min-w-0">
                <div className="font-bold text-sm tracking-tight text-[#F8FAFC] truncate" style={{ fontFamily: 'var(--font-inter)' }}>ProjectFlow</div>
                <div className="text-[10px] text-[#94A3B8] truncate">Royal University of Phnom Penh</div>
              </div>
            </button>

            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-0.5 ml-4 shrink-0">
              {NAV_LINKS.map((l) => (
                <button
                  key={l.label}
                  onClick={() => go(l.view)}
                  className={cn(
                    'px-3 py-1.5 text-sm rounded-lg transition-colors whitespace-nowrap',
                    view === l.view
                      ? 'text-[#F8FAFC] bg-[#2A3441]/40 font-medium'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#2A3441]/20'
                  )}
                  style={{ fontFamily: 'var(--font-inter)' }}
                >
                  {l.label}
                </button>
              ))}
            </div>

            {/* Right actions */}
            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setCommandOpen(true)}
                className="hidden lg:flex items-center gap-2 h-9 px-3 rounded-lg border border-[#2A3441]/50 bg-[#111827]/40 hover:bg-[#2A3441]/20 text-sm text-[#94A3B8] transition-colors shrink-0"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Search</span>
                <kbd className="text-[10px] font-mono border border-[#2A3441] rounded px-1">⌘K</kbd>
              </button>
              <ThemeToggle />
              {user ? (
                <button onClick={() => go('dashboard')} className="btn-premium-primary text-sm flex items-center gap-1.5" style={{ fontFamily: 'var(--font-inter)' }}>
                  Dashboard <ArrowRight className="h-3.5 w-3.5 btn-arrow" />
                </button>
              ) : (
                <>
                  <button onClick={() => go('login')} className="hidden sm:block text-sm text-[#94A3B8] hover:text-[#F8FAFC] px-3 py-2 transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>
                    Sign in
                  </button>
                  <button onClick={() => go('login')} className="btn-premium-primary text-sm flex items-center gap-1.5" style={{ fontFamily: 'var(--font-inter)' }}>
                    <span className="hidden sm:inline">Get started</span>
                    <span className="sm:hidden">Start</span>
                    <ArrowRight className="h-3.5 w-3.5 btn-arrow" />
                  </button>
                </>
              )}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden h-9 w-9 grid place-items-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#2A3441]/40 transition-colors shrink-0"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile menu */}
          {mobileOpen && (
            <div className="md:hidden border-t border-[#2A3441]/40 px-4 py-2 space-y-0.5">
              {NAV_LINKS.map((l) => (
                <button
                  key={l.label}
                  onClick={() => go(l.view)}
                  className="block w-full text-left px-3 py-2 text-sm text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#2A3441]/20 rounded-lg transition-colors"
                  style={{ fontFamily: 'var(--font-inter)' }}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </nav>
      </header>
    </>
  )
}

/** Shared marketing shell — premium dark background + nav + footer */
export function MarketingShell({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    document.body.style.backgroundColor = '#0B0F14'
    document.body.style.color = '#F8FAFC'
    return () => {
      document.body.style.backgroundColor = ''
      document.body.style.color = ''
    }
  }, [])
  return (
    <div className="premium-bg min-h-screen flex flex-col relative" style={{ fontFamily: 'var(--font-inter)', backgroundColor: '#0B0F14' }}>
      <MarketingNav />
      <main className="flex-1 relative z-10">{children}</main>
      <Footer />
    </div>
  )
}
