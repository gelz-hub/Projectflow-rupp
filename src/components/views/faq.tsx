'use client'

import * as React from 'react'
import { MarketingShell, PublicBand, PublicContent } from '@/components/app/marketing-shell'
import { BlockIcon } from '@/components/blocks'

const QUESTIONS = [
  {
    q: 'Who approves my proposal?',
    a: 'Your supervisor. They approve the proposal or ask you for changes, and you see the decision on your dashboard.',
  },
  { q: 'Who gives my score?', a: 'Your supervisor, and only your supervisor. Admins do not give scores.' },
  { q: 'Can I work in a team?', a: 'Yes, when your supervisor chooses it. They decide between team and solo for each project.' },
  {
    q: 'Does everyone in a team get the same score?',
    a: 'Your supervisor decides. They can give one score to the whole team or a separate score to each student.',
  },
  {
    q: 'What happens if I miss a deadline?',
    a: 'The deadline shows as overdue. Write to your supervisor as soon as you can and agree on what to do next.',
  },
  { q: 'How do I reach my supervisor?', a: 'Open Messages and write to them, or plan a meeting. Both are in the menu after you sign in.' },
]

export function FaqView() {
  const [open, setOpen] = React.useState<number | null>(0)
  return (
    <MarketingShell>
      <PublicBand word="FAQ" intro="Short answers to the questions students ask most." />
      <PublicContent>
        <div className="max-w-[960px] divide-y-3 divide-foreground border-y-3 border-foreground">
          {QUESTIONS.map((item, i) => {
            const isOpen = open === i
            return (
              <div key={item.q}>
                <h2>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-${i}`}
                    className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left"
                  >
                    <span className="display-xs">{item.q}</span>
                    <BlockIcon name={isOpen ? 'close' : 'plus'} />
                  </button>
                </h2>
                <p id={`faq-${i}`} hidden={!isOpen} className="pr-10 pb-6">{item.a}</p>
              </div>
            )
          })}
        </div>
      </PublicContent>
    </MarketingShell>
  )
}
