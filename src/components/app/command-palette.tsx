'use client'

import * as React from 'react'
import { useAppStore, homeViewForRole, type ViewId } from '@/lib/store'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Command, CommandInput, CommandList, CommandGroup, CommandItem, CommandSeparator, CommandEmpty } from '@/components/ui/command'
import { Search, Clock, ArrowRight, CornerDownLeft } from 'lucide-react'
import { NAV_ITEMS } from '@/lib/constants'
import {
  Home, LayoutDashboard, Newspaper, Images, Building2, GraduationCap,
  FolderKanban, BarChart3, CalendarDays, Video, Bell, Users,
} from 'lucide-react'

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Home, LayoutDashboard, Newspaper, Images, Building2, GraduationCap,
  FolderKanban, BarChart3, CalendarDays, Video, Bell, Users,
}

interface SearchResult {
  group: string
  items: { id: string; title: string; subtitle: string; view: ViewId; params: Record<string, string> }[]
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, navigate, user } = useAppStore()
  const [query, setQuery] = React.useState('')
  const [results, setResults] = React.useState<SearchResult[]>([])
  const [recent, setRecent] = React.useState<string[]>([])

  React.useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem('recent-searches') || '[]')
      setRecent(r)
    } catch {}
  }, [])

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandOpen(!useAppStore.getState().commandOpen)
      }
      if (e.key === 'Escape') setCommandOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setCommandOpen])

  React.useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const j = await r.json()
        setResults(j.results || [])
      } catch {
        setResults([])
      }
    }, 150)
    return () => clearTimeout(t)
  }, [query])

  const go = (view: ViewId, params: Record<string, string> = {}, label?: string) => {
    navigate(view, params)
    setCommandOpen(false)
    setQuery('')
    if (label) {
      const next = [label, ...recent.filter((r) => r !== label)].slice(0, 5)
      setRecent(next)
      localStorage.setItem('recent-searches', JSON.stringify(next))
    }
  }

  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent className="p-0 max-w-2xl gap-0 overflow-hidden top-[20%] translate-y-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Command palette</DialogTitle>
        </DialogHeader>
        <Command shouldFilter={false} className="rounded-none">
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <CommandInput
              placeholder="Search students, projects, departments, news…"
              value={query}
              onValueChange={setQuery}
              className="h-12"
            />
            <kbd className="ml-2 text-[10px] text-muted-foreground border rounded px-1.5 py-0.5">ESC</kbd>
          </div>
          <CommandList className="max-h-[420px]">
            <CommandEmpty>No results found.</CommandEmpty>

            {!query && recent.length > 0 && (
              <CommandGroup heading="Recent">
                {recent.map((r) => (
                  <CommandItem key={r} onSelect={() => setQuery(r)}>
                    <Clock className="mr-2 h-4 w-4 opacity-50" />
                    {r}
                  </CommandItem>
                ))}
                <CommandSeparator />
              </CommandGroup>
            )}

            {!query && (
              <CommandGroup heading="Quick navigation">
                {NAV_ITEMS.map((item) => {
                  const Icon = ICONS[item.icon] ?? Home
                  // "Dashboard" always means the role's own home view — for Admin
                  // that's the Admin Panel, not the generic personal dashboard
                  // (see homeViewForRole), so this stays consistent with the
                  // sidebar's "Dashboard" item and where login lands.
                  const targetView = item.id === 'dashboard' ? homeViewForRole(user?.role) : item.id
                  return (
                    <CommandItem
                      key={item.id}
                      onSelect={() => go(targetView, {}, item.label)}
                      className="flex items-center"
                    >
                      <Icon className="mr-2 h-4 w-4" />
                      <span className="flex-1">{item.label}</span>
                      <span className="text-xs text-muted-foreground">{item.description}</span>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}

            {query && results.length === 0 && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                <Search className="h-8 w-8 mx-auto mb-2 opacity-30" />
                No matches for "{query}"
              </div>
            )}

            {results.map((g) => (
              <CommandGroup key={g.group} heading={g.group}>
                {g.items.map((it) => (
                  <CommandItem
                    key={`${g.group}-${it.id}`}
                    onSelect={() => go(it.view, it.params, it.title)}
                    className="flex items-center"
                  >
                    <div className="mr-2 h-6 w-6 rounded bg-muted grid place-items-center text-[10px] font-semibold">
                      {g.group[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{it.title}</div>
                      <div className="text-xs text-muted-foreground truncate">{it.subtitle}</div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 opacity-50" />
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
          <div className="border-t px-3 py-2 flex items-center justify-between text-[11px] text-muted-foreground">
            <div className="flex gap-3">
              <span className="flex items-center gap-1"><kbd className="border rounded px-1">↑↓</kbd> navigate</span>
              <span className="flex items-center gap-1"><CornerDownLeft className="h-3 w-3" /> select</span>
            </div>
            <span>Powered by RUPP ProjectFlow</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
