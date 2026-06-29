'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays, MapPin, Clock, ArrowRight, Sparkles, ChevronRight,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MarketingShell } from '@/components/app/marketing-shell'
import { SmartImage, SectionHeading, EmptyState } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { format, isAfter, isBefore } from 'date-fns'

interface ContentItem {
  id: string; type: string; title: string; excerpt: string; coverImage: string
  authorName: string; authorAvatar: string; readTime: number; createdAt: string
  eventDate: string | null; eventLocation: string | null; category: string
}

export function EventsView() {
  const { navigate } = useAppStore()
  const [tab, setTab] = React.useState<'upcoming' | 'past' | 'all'>('upcoming')
  const { data, loading } = useFetch<{ items: ContentItem[] }>('/api/contents?type=EVENT&limit=50')
  const all = data?.items ?? []
  const now = new Date()
  const upcoming = all.filter((e) => e.eventDate && isAfter(new Date(e.eventDate), now))
  const past = all.filter((e) => e.eventDate && isBefore(new Date(e.eventDate), now))
  const displayed = tab === 'upcoming' ? upcoming : tab === 'past' ? past : all

  return (
    <MarketingShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="absolute top-1/4 -left-32 h-72 w-72 rounded-full bg-accent/20 blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-32 h-80 w-80 rounded-full bg-primary/20 blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-12 lg:pt-20 lg:pb-16">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full liquid-glass px-3 py-1 text-xs font-medium text-muted-foreground mb-6"
          >
            <CalendarDays className="h-3 w-3 text-primary" />
            Events
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] max-w-3xl"
          >
            Talks, workshops & <span className="text-gradient">hackathons at RUPP.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl leading-relaxed"
          >
            Career fairs, TechFest, seminars, workshops, and competitions — everything happening across the Royal University of Phnom Penh, all in one place.
          </motion.p>
        </div>
      </section>

      {/* Events list */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList>
              <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
              <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
              <TabsTrigger value="all">All ({all.length})</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" size="sm" onClick={() => navigate('calendar')}>
            <CalendarDays className="h-3.5 w-3.5 mr-1" /> Open calendar
          </Button>
        </div>

        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <div className="aspect-[4/3] animate-shimmer" />
                <CardContent className="p-4">
                  <div className="h-4 w-1/3 bg-muted rounded animate-shimmer mb-2" />
                  <div className="h-5 w-2/3 bg-muted rounded animate-shimmer" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && displayed.length === 0 && (
          <EmptyState
            title="No events found"
            description={tab === 'upcoming' ? 'There are no upcoming events at the moment. Check back soon.' : 'No past events match this filter.'}
            action={<Button onClick={() => setTab('all')}>Show all events</Button>}
          />
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayed.map((e, i) => (
            <motion.button
              key={e.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              onClick={() => navigate('news-detail', { id: e.id })}
              className="text-left group"
            >
              <Card className="overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 transition-all border-border/60">
                <div className="relative">
                  <SmartImage src={e.coverImage} alt={e.title} className="aspect-[4/3]" />
                  {e.eventDate && (
                    <div className="absolute top-3 left-3 rounded-lg liquid-glass px-2.5 py-1.5 text-center shadow">
                      <div className="text-xs font-semibold uppercase text-primary leading-none">{format(new Date(e.eventDate), 'MMM')}</div>
                      <div className="text-lg font-bold leading-none mt-0.5">{format(new Date(e.eventDate), 'd')}</div>
                    </div>
                  )}
                  {e.eventDate && isAfter(new Date(e.eventDate), now) && (
                    <Badge className="absolute top-3 right-3 bg-success/90 text-success-foreground">Upcoming</Badge>
                  )}
                </div>
                <CardContent className="p-5">
                  <Badge variant="secondary" className="mb-2 bg-accent/15 text-accent-foreground">{e.category}</Badge>
                  <h3 className="font-semibold text-lg leading-snug mb-2 group-hover:text-primary transition-colors line-clamp-2">{e.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{e.excerpt}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {e.eventDate && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {format(new Date(e.eventDate), 'MMM d, h:mm a')}
                      </span>
                    )}
                    {e.eventLocation && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {e.eventLocation}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-1 text-sm text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    View details <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </CardContent>
              </Card>
            </motion.button>
          ))}
        </div>
      </div>

      {/* CTA */}
      <section className="py-16 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <SectionHeading
            align="center"
            eyebrow="Never miss an event"
            title="Sync RUPP events to your calendar"
            description="Export the full RUPP calendar to .ics or Google Calendar and get reminders on your phone."
          />
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" onClick={() => navigate('calendar')} className="h-12 px-6 text-base bg-primary text-primary-foreground">
              Open calendar <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('news')} className="h-12 px-6 text-base">
              Browse all news
            </Button>
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
