'use client'

import * as React from 'react'
import { useAppStore, homeViewForRole, type ViewId } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Footer } from '@/components/app/footer'
import { BlockIcon, Lettering, Logo, PageBody, PageHeader } from '@/components/blocks'
import { cn } from '@/lib/utils'

const NAV_LINKS: { label: string; view: ViewId; also?: ViewId[] }[] = [
  { label: 'Features', view: 'features' },
  { label: 'News', view: 'news', also: ['news-detail'] },
  { label: 'Events', view: 'events' },
  { label: 'Faculties', view: 'departments', also: ['department-detail'] },
  { label: 'FAQ', view: 'faq' },
]

export function MarketingNav() {
  const { navigate, setCommandOpen, view, user } = useAppStore()
  const [open, setOpen] = React.useState(false)

  const go = (v: ViewId) => {
    setOpen(false)
    navigate(v)
  }
  const isCurrent = (l: (typeof NAV_LINKS)[number]) => view === l.view || !!l.also?.includes(view)

  return (
    <header className={cn('sticky top-0 z-40 bg-accent text-accent-foreground', open && 'border-b-3 border-foreground')}>
      <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-5 py-2.5 lg:gap-8 lg:px-[72px] lg:py-4">
        <button onClick={() => go('landing')} className="flex min-h-11 items-center gap-3" aria-label="ProjectFlow, home">
          <Logo className="w-20 lg:w-[110px]" />
          <span className="display text-[17px] leading-[1.2] lg:text-[20px]">ProjectFlow</span>
        </button>

        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((l) => (
            <button
              key={l.label}
              onClick={() => go(l.view)}
              aria-current={isCurrent(l) ? 'page' : undefined}
              className={cn(
                'min-h-11 border-y-4 border-transparent text-[17px] leading-[1.3] font-semibold hover:border-b-foreground',
                isCurrent(l) && 'border-b-foreground'
              )}
            >
              {l.label}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:gap-5">
          <button onClick={() => setCommandOpen(true)} className="hidden size-11 place-items-center lg:grid" aria-label="Search">
            <BlockIcon name="search" />
          </button>
          {user ? (
            <Button className="hidden lg:inline-flex" onClick={() => go(homeViewForRole(user.role))}>Dashboard</Button>
          ) : (
            <>
              <button onClick={() => go('login')} className="hidden min-h-11 text-[17px] font-semibold hover:underline lg:block">
                Sign in
              </button>
              <Button className="hidden hover:bg-background lg:inline-flex" onClick={() => go('login')}>Get started</Button>
            </>
          )}
          <button
            onClick={() => setOpen(!open)}
            className="grid size-11 place-items-center lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <BlockIcon name="close" /> : <MenuBars />}
          </button>
        </div>
      </div>

      {open && (
        <nav aria-label="Main" className="flex flex-col border-t-3 border-foreground bg-background p-2 lg:hidden">
          {NAV_LINKS.map((l) => (
            <button
              key={l.label}
              onClick={() => go(l.view)}
              aria-current={isCurrent(l) ? 'page' : undefined}
              className={cn('min-h-11 px-3 text-left text-[17px] font-semibold', isCurrent(l) && 'bg-primary text-primary-foreground')}
            >
              {l.label}
            </button>
          ))}
          <div className="p-3">
            <Button className="w-full" onClick={() => go(user ? homeViewForRole(user.role) : 'login')}>
              {user ? 'Dashboard' : 'Sign in'}
            </Button>
          </div>
        </nav>
      )}
    </header>
  )
}

export function MenuBars() {
  return (
    <span aria-hidden="true" className="flex w-[18px] flex-col gap-1">
      <span className="h-[3px] bg-foreground" />
      <span className="h-[3px] bg-foreground" />
      <span className="h-[3px] bg-foreground" />
    </span>
  )
}

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <MarketingNav />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

/** Green band with the lettering title that opens every public page. */
export function PublicBand({
  word,
  intro,
  children,
}: {
  word: React.ComponentProps<typeof Lettering>['word']
  intro?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className="bg-accent text-accent-foreground">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 pt-6 pb-6 lg:gap-6 lg:px-[72px] lg:pb-14">
        <Lettering word={word} />
        {intro && <p className="body-l max-w-[620px]">{intro}</p>}
        {children}
      </div>
    </section>
  )
}

/** Content width shared by the public pages. */
export function PublicContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mx-auto max-w-[1440px] px-5 py-5 lg:px-[72px] lg:py-14', className)} {...props} />
}

/**
 * News and faculty screens open both with and without an account: visitors get
 * the public band, signed-in people the same title band as the other screens.
 */
export function SharedScreen({
  word,
  title,
  eyebrow,
  intro,
  actions,
  children,
}: {
  /** Drawn as lettering for visitors. Leave out on detail pages. */
  word?: React.ComponentProps<typeof Lettering>['word']
  title: React.ReactNode
  eyebrow?: React.ReactNode
  intro?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const user = useAppStore((s) => s.user)
  if (user) {
    return (
      <>
        <PageHeader title={title} subtitle={intro ?? eyebrow} actions={actions} />
        <PageBody>{children}</PageBody>
      </>
    )
  }
  return (
    <>
      {word ? (
        <PublicBand word={word} intro={intro} />
      ) : (
        <section className="bg-accent text-accent-foreground">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 pt-6 pb-8 lg:px-[72px] lg:pb-14">
            {eyebrow && <p className="text-[17px] font-semibold">{eyebrow}</p>}
            <h1 className="display-l max-w-[1100px] break-words">{title}</h1>
            {intro && <p className="body-l max-w-[620px]">{intro}</p>}
          </div>
        </section>
      )}
      <PublicContent className="flex flex-col gap-6 lg:py-10">{children}</PublicContent>
    </>
  )
}
