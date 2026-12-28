'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Button } from '@/components/ui/button'
import { MarketingShell, PublicBand, PublicContent } from '@/components/app/marketing-shell'
import { DateRow } from '@/components/blocks'

const PROMISES = [
  {
    title: 'Deadlines you can see',
    text: 'The next due date is the first thing on your dashboard, with the days that are left.',
  },
  {
    title: 'Approvals that keep moving',
    text: 'Students see who has the proposal and for how long. Supervisors see the longest wait first.',
  },
  {
    title: 'Questions that get answers',
    text: 'Messages, meetings and feedback stay together with the project they are about.',
  },
]

const ROLES = [
  { name: 'Students', text: 'Write a proposal, work alone or in a team, meet the supervisor and see the final score.' },
  { name: 'Supervisors', text: 'Approve proposals, choose team or solo for each project, run meetings and give scores.' },
  { name: 'Admins', text: 'Manage people and departments, and spot projects that are running late.' },
]

interface EventItem {
  id: string
  title: string
  eventDate: string | null
  eventLocation: string | null
}

export function LandingView() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: EventItem[] }>('/api/contents?type=EVENT&limit=50')

  // The next two events. When nothing is coming up, the two most recent ones.
  const events = React.useMemo(() => {
    const dated = (data?.items ?? []).filter((e): e is EventItem & { eventDate: string } => !!e.eventDate)
    const time = (e: { eventDate: string }) => new Date(e.eventDate).getTime()
    const next = dated.filter((e) => time(e) >= Date.now()).sort((a, b) => time(a) - time(b))
    return (next.length > 0 ? next : dated.sort((a, b) => time(b) - time(a))).slice(0, 2)
  }, [data])

  return (
    <MarketingShell>
      <PublicBand word="PROJECTFLOW">
        <div className="flex flex-col gap-4 lg:mt-3 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <h2 className="display-l max-w-[640px]">Finish your <span className="whitespace-nowrap">final-year</span> project on time</h2>
          <div className="flex flex-col gap-4 lg:w-[480px] lg:gap-6">
            <p className="body-l">Send your proposal, meet your supervisor and get your score in one place, made for RUPP.</p>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Button className="hover:bg-background" onClick={() => navigate('login')}>Get started</Button>
              <Button variant="outline" onClick={() => navigate('features')}>See features</Button>
            </div>
          </div>
        </div>
      </PublicBand>

      <PublicContent className="flex flex-col gap-14 lg:gap-20">
        <ul className="grid gap-5 lg:grid-cols-3 lg:gap-0 lg:divide-x-6 lg:divide-foreground lg:border-6 lg:border-foreground">
          {PROMISES.map((p) => (
            <li key={p.title} className="flex flex-col gap-3 border-6 border-foreground p-5 lg:border-y-0 lg:border-r-0 lg:p-8 lg:first:border-l-0">
              <h3 className="display-s">{p.title}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>

        <section className="flex flex-col gap-8">
          <h2 className="display-m">What each person does here</h2>
          <dl className="divide-y-3 divide-foreground border-y-3 border-foreground">
            {ROLES.map((r) => (
              <div key={r.name} className="flex flex-col gap-2 py-6 lg:flex-row lg:gap-10">
                <dt className="display-s shrink-0 lg:w-[400px]">{r.name}</dt>
                <dd className="body-l">{r.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {events.length > 0 && (
          <section className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <h2 className="display-m">Events at RUPP</h2>
              <button className="link min-h-11" onClick={() => navigate('events')}>See all events</button>
            </div>
            <div className="grid gap-5 lg:grid-cols-2 lg:gap-6">
              {events.map((e) => (
                <DateRow
                  key={e.id}
                  date={e.eventDate}
                  title={e.title}
                  detail={e.eventLocation}
                  onClick={() => navigate('news-detail', { id: e.id })}
                />
              ))}
            </div>
          </section>
        )}
      </PublicContent>
    </MarketingShell>
  )
}
