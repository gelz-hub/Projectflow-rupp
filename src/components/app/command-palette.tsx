'use client'

import * as React from 'react'
import { useAppStore, canAccess, homeViewForRole, type ViewId } from '@/lib/store'
import { useHasGallery } from '@/hooks/use-has-gallery'
import { NAV_ITEMS } from '@/lib/constants'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

interface ResultGroup {
  group: string
  items: { id: string; title: string; subtitle: string; view: ViewId; params: Record<string, string> }[]
}

const RECENT_KEY = 'recent-searches'
const VISITOR_PAGES: { id: ViewId; label: string }[] = [
  { id: 'features', label: 'Features' },
  { id: 'news', label: 'News' },
  { id: 'events', label: 'Events' },
  { id: 'departments', label: 'Faculties' },
  { id: 'faq', label: 'FAQ' },
  { id: 'login', label: 'Sign in' },
]

/** Search window: the search box in the top bar, or Ctrl K. */
export function CommandPalette() {
  const { commandOpen, setCommandOpen, navigate, user } = useAppStore()
  const hasGallery = useHasGallery(commandOpen && !!user)
  const [query, setQuery] = React.useState('')
  /** The results and the words they belong to, so old results never show for new words. */
  const [found, setFound] = React.useState<{ query: string; groups: ResultGroup[]; failed?: boolean } | null>(null)
  const [recent, setRecent] = React.useState<string[]>([])

  React.useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'))
    } catch {}
  }, [])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen(!useAppStore.getState().commandOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setCommandOpen])

  const q = query.trim()
  React.useEffect(() => {
    if (!q) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
        .then((j) => setFound({ query: q, groups: j.results ?? [] }))
        .catch(() => !ctrl.signal.aborted && setFound({ query: q, groups: [], failed: true }))
    }, 200)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [q])

  const pages = user
    ? NAV_ITEMS.filter((i) => (i.id !== 'gallery' || hasGallery) && i.id !== 'landing' && i.id !== 'admin' && (i.id === 'dashboard' || canAccess(user.role, i.id)))
    : VISITOR_PAGES
  const results = found?.query === q ? found : null

  const go = (view: ViewId, params: Record<string, string> = {}, remember?: string) => {
    navigate(view, params)
    setCommandOpen(false)
    setQuery('')
    if (remember) {
      const next = [remember, ...recent.filter((r) => r !== remember)].slice(0, 5)
      setRecent(next)
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next))
      } catch {}
    }
  }

  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent showCloseButton={false} className="top-[10%] translate-y-0 gap-0 p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Type a word, then choose a result.</DialogDescription>
        <Command shouldFilter={false}>
          <CommandInput placeholder="Search projects, people, news" value={query} onValueChange={setQuery} />
          <CommandList className="max-h-[60dvh]">
            {!q && recent.length > 0 && (
              <CommandGroup heading="You searched for">
                {recent.map((r) => <CommandItem key={r} value={`recent-${r}`} onSelect={() => setQuery(r)}>{r}</CommandItem>)}
              </CommandGroup>
            )}
            {!q && (
              <CommandGroup heading="Go to">
                {pages.map((p) => (
                  <CommandItem key={p.id} value={`page-${p.id}`} onSelect={() => go(p.id === 'dashboard' ? homeViewForRole(user?.role) : p.id)}>{p.label}</CommandItem>
                ))}
              </CommandGroup>
            )}
            {q && !results && <p className="p-6 text-[17px]">Searching…</p>}
            {results?.groups.length === 0 && (
              <p className="p-6 text-[17px]">{results.failed ? 'The search did not work. Please try again.' : `Nothing found for “${q}”.`}</p>
            )}
            {results?.groups.map((g) => (
              <CommandGroup key={g.group} heading={g.group}>
                {g.items.map((it) => (
                  <CommandItem key={it.id} value={`${g.group}-${it.id}`} onSelect={() => go(it.view, it.params, it.title)}>
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{it.title}</span>
                      {it.subtitle && <span className="block truncate text-[15px]">{it.subtitle}</span>}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
