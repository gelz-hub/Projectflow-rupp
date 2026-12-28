'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { MarketingShell, PublicBand, PublicContent } from '@/components/app/marketing-shell'
import { Button } from '@/components/ui/button'
import { BlockTabs, Empty, dateParts } from '@/components/blocks'

interface EventItem {
  id: string
  title: string
  excerpt: string
  eventDate: string | null
  eventLocation: string | null
}
type Filter = 'upcoming' | 'past' | 'all'

function EventCard({ event, onOpen }: { event: EventItem; onOpen: () => void }) {
  const d = event.eventDate ? dateParts(event.eventDate) : null
  return (
    <button onClick={onOpen} className="flex flex-col border-6 border-foreground bg-card text-left hover:[&_.link]:decoration-[3px]">
      {d && (
        <span className="flex w-full border-b-6 border-foreground">
          <span className="number-date border-r-6 border-foreground bg-accent px-4 py-3 text-accent-foreground lg:px-7">{d.day.padStart(2, '0')}</span>
          <span className="flex flex-1 flex-col justify-between gap-1 p-4 text-[17px] leading-[1.5] font-semibold lg:p-6">
            <span>{d.weekday}</span>
            <span>
              {d.monthLong}
              <br />
              {d.year}
            </span>
          </span>
        </span>
      )}
      <span className="flex w-full flex-1 flex-col gap-3 p-6">
        <span className="display text-[26px] leading-[1.08] lg:text-[38px]">{event.title}</span>
        <span>{event.excerpt}</span>
        <span className="mt-auto flex min-h-11 flex-wrap items-center justify-between gap-x-4 pt-2">
          <span className="font-semibold">{event.eventLocation}</span>
          <span className="link">See event</span>
        </span>
      </span>
    </button>
  )
}

export function EventsView() {
  const { navigate } = useAppStore()
  const [picked, setPicked] = React.useState<Filter>('upcoming')
  const { data, loading } = useFetch<{ items: EventItem[] }>('/api/contents?type=EVENT&limit=50')

  const all = data?.items ?? []
  const time = (e: EventItem) => new Date(e.eventDate ?? 0).getTime()
  const now = Date.now()
  const lists: Record<Filter, EventItem[]> = {
    upcoming: all.filter((e) => e.eventDate && time(e) >= now).sort((a, b) => time(a) - time(b)),
    past: all.filter((e) => e.eventDate && time(e) < now).sort((a, b) => time(b) - time(a)),
    all: [...all].sort((a, b) => time(b) - time(a)),
  }
  const shown = lists[picked]

  return (
    <MarketingShell>
      <PublicBand
        word="EVENTS"
        intro="Career fairs, TechFest, seminars, workshops and competitions across the Royal University of Phnom Penh."
      />
      <PublicContent className="flex flex-col gap-5 lg:gap-8 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BlockTabs
            label="Show events"
            value={picked}
            onChange={setPicked}
            options={[
              { value: 'upcoming', label: 'Upcoming', count: lists.upcoming.length },
              { value: 'past', label: 'Past', count: lists.past.length },
              { value: 'all', label: 'All', count: lists.all.length },
            ]}
          />
          <button className="link min-h-11" onClick={() => navigate('calendar')}>Open calendar</button>
        </div>

        {loading ? (
          <div className="grid gap-5 lg:grid-cols-2 lg:gap-6" aria-label="Loading events">
            <div className="h-[400px] animate-shimmer" />
            <div className="h-[400px] animate-shimmer" />
          </div>
        ) : shown.length === 0 ? (
          <Empty
            title={picked === 'past' ? 'No past events yet' : 'Nothing is scheduled yet'}
            description={picked === 'past' ? 'Events move here after their date.' : 'New events appear here as soon as a faculty publishes them.'}
            action={
              picked === 'upcoming' && lists.past.length > 0 ? (
                <Button onClick={() => setPicked('past')}>Show past events</Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
            {shown.map((e) => (
              <EventCard key={e.id} event={e} onOpen={() => navigate('news-detail', { id: e.id })} />
            ))}
          </div>
        )}
      </PublicContent>
    </MarketingShell>
  )
}
