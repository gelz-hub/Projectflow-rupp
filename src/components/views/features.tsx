'use client'

import * as React from 'react'
import { MarketingShell, PublicBand, PublicContent } from '@/components/app/marketing-shell'
import { DateRow, Steps } from '@/components/blocks'
import { cn } from '@/lib/utils'

/** Drawn examples, not live data. Hidden from screen readers: the text beside each one says the same. */
function Example({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('flex w-full flex-col gap-4 border-6 border-foreground bg-accent p-5 text-accent-foreground lg:w-[620px] lg:shrink-0 lg:p-8', className)}
    >
      {children}
    </div>
  )
}

const FEATURES = [
  {
    title: 'Next deadline first',
    text: 'Every student and supervisor opens the app on the date that matters most.',
    example: (
      <Example>
        <DateRow date="2027-01-15" title="Chapter 1 draft" detail="11 days left" />
        <DateRow date="2027-01-29" title="Progress report" detail="25 days left" />
      </Example>
    ),
  },
  {
    title: 'A proposal you can follow',
    text: 'You always know which step the proposal is on, and how long your supervisor has had it.',
    example: (
      <Example>
        <Steps
          steps={[
            { label: 'Sent', detail: '4 Jan', state: 'done' },
            { label: 'In review', detail: '2 days', state: 'current' },
            { label: 'Decision', detail: 'By 11 Jan', state: 'next' },
          ]}
        />
      </Example>
    ),
  },
  {
    title: 'Team or solo, project by project',
    text: 'The supervisor decides who works together. In a team, the supervisor can give one shared score or a score for each student.',
    example: (
      <Example className="items-center">
        <div className="flex border-3 border-foreground text-[17px] font-bold">
          <span className="flex min-h-12 items-center bg-primary px-5 text-primary-foreground">Team</span>
          <span className="flex min-h-12 items-center bg-background px-5">Solo</span>
        </div>
        <div className="flex gap-3">
          {['DS', 'MK', 'RP'].map((i) => (
            <span key={i} className="grid size-11 place-items-center border-3 border-foreground text-[15px] font-bold">{i}</span>
          ))}
        </div>
      </Example>
    ),
  },
  {
    title: 'Talk where the work is',
    text: 'Messages, meeting notes and feedback sit next to the project, so nobody searches old chats.',
    example: (
      <Example>
        <p className="w-4/5 border-3 border-foreground bg-background px-4 py-4">Can we move the meeting to Thursday?</p>
        <p className="w-4/5 self-end bg-primary px-4 py-4 text-primary-foreground">Yes, 10:00 in Room 204.</p>
      </Example>
    ),
  },
]

export function FeaturesView() {
  return (
    <MarketingShell>
      <PublicBand word="FEATURES" intro="Everything a final-year project needs, from the first idea to the final score." />
      <PublicContent className="flex flex-col gap-14 lg:gap-[72px] lg:py-[72px]">
        {FEATURES.map((f, i) => (
          <section
            key={f.title}
            className={cn('flex flex-col gap-6 lg:items-center lg:justify-between lg:gap-[72px]', i % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse')}
          >
            <div className="flex flex-1 flex-col gap-4">
              <h2 className="display-m">{f.title}</h2>
              <p className="body-l">{f.text}</p>
            </div>
            {f.example}
          </section>
        ))}
      </PublicContent>
    </MarketingShell>
  )
}
