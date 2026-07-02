'use client'

import * as React from 'react'
import {
  Sparkles, ArrowRight, Search, Menu, X, Sun, Moon, Monitor,
} from 'lucide-react'
import { useAppStore, type ViewId } from '@/lib/store'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Footer } from '@/components/app/footer'

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="h-9 w-9" />
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg">
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : theme === 'system' ? <Monitor className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>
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
  const [scrolled, setScrolled] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const go = (v: ViewId) => {
    setMobileOpen(false)
    navigate(v)
  }

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-4 pt-3">
      <div
        className={
          'max-w-7xl mx-auto rounded-2xl transition-all duration-300 ' +
          (scrolled ? 'liquid-glass shadow-lg' : 'liquid-glass border-transparent')
        }
      >
        <div className="h-14 flex items-center gap-2 px-3 sm:px-4">
          {/* Logo + title — fixed logo, flexible text with truncation */}
          <button
            onClick={() => go('landing')}
            className="flex items-center gap-2 min-w-0 shrink-0"
          >
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="leading-tight min-w-0">
              <div className="font-bold text-sm tracking-tight truncate">RUPP ProjectFlow</div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider truncate hidden min-[400px]:block">Royal University of Phnom Penh</div>
            </div>
          </button>

          {/* Desktop nav links */}
          <nav className="hidden md:flex items-center gap-0.5 ml-2 lg:ml-3 shrink-0">
            {NAV_LINKS.map((l) => (
              <button
                key={l.label}
                onClick={() => go(l.view)}
                className={
                  'px-3 py-1.5 text-sm rounded-lg transition-colors whitespace-nowrap ' +
                  (view === l.view || (l.view === 'departments' && view === 'departments')
                    ? 'text-foreground bg-foreground/5 font-medium'
                    : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5')
                }
              >
                {l.label}
              </button>
            ))}
          </nav>

          {/* Right side actions — always visible, consistent spacing */}
          <div className="ml-auto flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden lg:flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-background/40 hover:bg-muted text-sm text-muted-foreground transition-colors shrink-0"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search…</span>
              <kbd className="text-[10px] font-mono border rounded px-1">⌘K</kbd>
            </button>
            <ThemeToggle />
            {user ? (
              <>
                <Avatar className="h-9 w-9 ring-2 ring-background cursor-pointer shrink-0" onClick={() => go('dashboard')}>
                  <AvatarImage src={user.avatar} />
                  <AvatarFallback>{user.name[0]}</AvatarFallback>
                </Avatar>
                <Button size="sm" onClick={() => go('dashboard')} className="bg-primary text-primary-foreground h-9 hidden sm:inline-flex shrink-0">
                  Dashboard <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => go('login')} className="hidden sm:inline-flex shrink-0">
                  Sign in
                </Button>
                <Button size="sm" onClick={() => go('login')} className="bg-primary text-primary-foreground h-9 shrink-0">
                  <span className="hidden sm:inline">Get started</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:ml-1" />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-9 w-9 shrink-0"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        {mobileOpen && (
          <div className="md:hidden border-t border-border/40 px-3 py-2 space-y-1">
            {NAV_LINKS.map((l) => (
              <button
                key={l.label}
                onClick={() => go(l.view)}
                className="block w-full text-left px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors"
              >
                {l.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  )
}

/** Shared marketing shell — liquid glass nav + content + footer */
export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <MarketingNav />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
