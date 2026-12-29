'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useSavedNews } from '@/hooks/use-saved-news'
import { SharedScreen } from '@/components/app/marketing-shell'
import { BlockTabs, Empty, Loading, dateParts } from '@/components/blocks'
import { SmartImage } from '@/components/ui-shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface NewsItem { id: string; type: string; title: string; excerpt: string; coverImage: string; createdAt: string }

const PAGE_SIZE = 9
const FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'NEWS', label: 'News' },
  { value: 'ANNOUNCEMENT', label: 'Announcements' },
  { value: 'EVENT', label: 'Events' },
  { value: 'WORKSHOP', label: 'Workshops' },
  { value: 'SCHOLARSHIP', label: 'Scholarships' },
  { value: 'COMPETITION', label: 'Competitions' },
  { value: 'SAVED', label: 'Saved' },
]

export const longDate = (value: string) => {
  const d = dateParts(value)
  return `${d.day} ${d.monthLong} ${d.year}`
}

export function NewsView() {
  const { navigate } = useAppStore()
  const { data, loading, error, refetch } = useFetch<{ items: NewsItem[] }>('/api/contents?limit=100')
  const { saved } = useSavedNews()
  const [filter, setFilter] = React.useState('ALL')
  const [search, setSearch] = React.useState('')
  const [visible, setVisible] = React.useState(PAGE_SIZE)

  const all = data?.items ?? []
  const inFilter = (n: NewsItem, f: string) => f === 'ALL' || (f === 'SAVED' ? saved.includes(n.id) : n.type === f)
  const q = search.trim().toLowerCase()
  const shown = all
    .filter((n) => inFilter(n, filter) && (!q || `${n.title} ${n.excerpt}`.toLowerCase().includes(q)))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
  // A kind of story with nothing in it gets no button.
  const options = FILTERS.filter((f) => f.value === filter || all.some((n) => inFilter(n, f.value)))

  return (
    <SharedScreen word="NEWS" title="News" intro="Stories and notices for final-year students and supervisors.">
      <div className="flex flex-col gap-4">
        <BlockTabs label="Show" value={filter} onChange={(v) => { setFilter(v); setVisible(PAGE_SIZE) }} options={options} />
        <Input className="md:max-w-[360px]" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a story" aria-label="Find a story" />
      </div>
      {loading && !data ? (
        <Loading rows={4} />
      ) : error ? (
        <Empty title="We could not load the news" action={<Button onClick={refetch}>Try again</Button>} />
      ) : shown.length === 0 ? (
        <Empty title="No stories found" description="Try another word or show everything." action={<Button variant="outline" onClick={() => { setSearch(''); setFilter('ALL') }}>Show everything</Button>} />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
            {shown.slice(0, visible).map((n) => (
              <button key={n.id} onClick={() => navigate('news-detail', { id: n.id })} className="group flex min-w-0 flex-col border-6 border-foreground bg-card text-left">
                <SmartImage src={n.coverImage} alt="" className="h-[200px] w-full shrink-0 border-b-6 border-foreground" />
                <span className="flex flex-col gap-3 p-6">
                  <span className="text-[15px] font-bold">{longDate(n.createdAt)}</span>
                  <span className="display-s break-words group-hover:underline">{n.title}</span>
                  <span className="line-clamp-3 text-[17px]">{n.excerpt}</span>
                </span>
              </button>
            ))}
          </div>
          {shown.length > visible && <Button variant="outline" className="w-fit" onClick={() => setVisible((v) => v + PAGE_SIZE)}>Show more</Button>}
        </>
      )}
    </SharedScreen>
  )
}
