'use client'

import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/**
 * The Blocks design system: black, green and white, square corners and thick
 * frames (6px on cards, 3px on controls and dividers). These are the parts the
 * screens share. Buttons, inputs, tabs and dialogs live in components/ui.
 */

const LETTERING = {
  PROJECTFLOW: { src: '/blocks/lettering-projectflow.svg', width: 890 },
  FEATURES: { src: '/blocks/lettering-features.svg', width: 650 },
  EVENTS: { src: '/blocks/lettering-events.svg', width: 490 },
  NEWS: { src: '/blocks/lettering-news.svg', width: 330 },
  FACULTIES: { src: '/blocks/lettering-faculties.svg', width: 730 },
  FAQ: { src: '/blocks/lettering-faq.svg', width: 250 },
} as const

/** The RUPP block logo. `className` sets the width; the ratio is kept. */
export function Logo({ tone = 'black', className }: { tone?: 'black' | 'white'; className?: string }) {
  return (
    <img
      src={tone === 'white' ? '/blocks/logo-white.svg' : '/blocks/logo-black.svg'}
      alt="RUPP"
      width={110}
      height={30}
      className={cn('block h-auto w-[110px] shrink-0', className)}
    />
  )
}

/** A page title drawn from the logo grid. Renders the page's h1 by default. */
export function Lettering({
  word,
  as: Tag = 'h1',
  className,
}: {
  word: keyof typeof LETTERING
  as?: 'h1' | 'div'
  className?: string
}) {
  const { src, width } = LETTERING[word]
  return (
    <Tag className={cn('w-full', className)} style={{ maxWidth: Math.min(1296, Math.round(width * 2.645)) }}>
      <img src={src} alt={word} width={width} height={90} className="block h-auto w-full" />
    </Tag>
  )
}

/** The design's own icons. Decorative: name the button around them. */
export function BlockIcon({ name, className }: { name: 'bell' | 'search' | 'close' | 'plus'; className?: string }) {
  return <img src={`/blocks/icon-${name}.svg`} alt="" width={24} height={24} className={cn('block size-6 shrink-0', className)} />
}

/** Green title band at the top of every signed-in screen. */
export function PageHeader({
  title,
  subtitle,
  actions,
  children,
}: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="border-b-3 border-foreground bg-accent text-accent-foreground">
      <div className="flex flex-col gap-5 px-5 py-6 md:px-10 md:py-8 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <h1 className="display-l break-words">{title}</h1>
          {subtitle && <p className="body-l mt-2 max-w-[760px]">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
      {children && <div className="px-5 pb-6 md:px-10 md:pb-8">{children}</div>}
    </div>
  )
}

/** Content area under a PageHeader. */
export function PageBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-6 px-5 py-6 md:p-10', className)} {...props} />
}

export type StatusTone = 'good' | 'waiting' | 'action' | 'draft'

const STATUS_TONE: Record<StatusTone, string> = {
  good: 'bg-accent text-accent-foreground',
  waiting: 'bg-background text-foreground',
  action: 'bg-primary text-primary-foreground',
  draft: 'border-dashed bg-background text-foreground',
}

/** Status label. The frame and the words carry the meaning, not only the color. */
export function Status({
  tone = 'waiting',
  className,
  children,
}: {
  tone?: StatusTone
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-1.5 border-3 border-foreground px-3 py-1 text-[15px] leading-[1.3] font-bold whitespace-nowrap',
        STATUS_TONE[tone],
        className
      )}
    >
      {children}
    </span>
  )
}

/** Big number with its label. */
export function Stat({
  number,
  label,
  onClick,
  className,
}: {
  number: React.ReactNode
  label: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  const body = (
    <>
      <span className="number-l block">{number}</span>
      <span className="block text-[17px] leading-[1.3] font-semibold">{label}</span>
    </>
  )
  const box = cn('flex flex-col gap-2 border-6 border-foreground bg-card p-5 text-left', className)
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(box, 'hover:bg-accent')}>
      {body}
    </button>
  ) : (
    <div className={box}>{body}</div>
  )
}

/** Day and month, the way every date is drawn in lists. */
export function dateParts(value: string | Date) {
  const d = new Date(value)
  return {
    day: d.toLocaleDateString('en-GB', { day: 'numeric' }),
    month: d.toLocaleDateString('en-GB', { month: 'short' }),
    monthLong: d.toLocaleDateString('en-GB', { month: 'long' }),
    year: d.toLocaleDateString('en-GB', { year: 'numeric' }),
    weekday: d.toLocaleDateString('en-GB', { weekday: 'long' }),
    time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  }
}

/** One dated line: green date cell, title and detail, and an underlined action. */
export function DateRow({
  date,
  title,
  detail,
  action = 'Open',
  onClick,
  className,
}: {
  date: string | Date
  title: React.ReactNode
  detail?: React.ReactNode
  action?: string
  onClick?: () => void
  className?: string
}) {
  const { day, month } = dateParts(date)
  const body = (
    <>
      <span className="flex w-[88px] shrink-0 flex-col items-center justify-center border-r-3 border-foreground bg-accent px-2 py-3 text-accent-foreground">
        <span className="display text-[38px] leading-[1.08]">{day}</span>
        <span className="text-[15px] leading-[1.3] font-bold">{month}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3 md:px-5">
        <span className="text-[17px] leading-[1.3] font-bold break-words">{title}</span>
        {detail && <span className="text-[15px] leading-[1.45] break-words">{detail}</span>}
      </span>
      {onClick && action && <span className="link hidden shrink-0 items-center pr-5 sm:flex">{action}</span>}
    </>
  )
  const box = cn('flex w-full items-stretch border-3 border-foreground bg-card text-left', className)
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(box, 'group hover:[&_.link]:decoration-[3px]')}>
      {body}
    </button>
  ) : (
    <div className={box}>{body}</div>
  )
}

export type StepState = 'done' | 'current' | 'next'

/** Progress as blocks: green is done, black is now, white is still to come. */
export function Steps({
  steps,
  className,
}: {
  steps: { label: string; detail?: React.ReactNode; state: StepState }[]
  className?: string
}) {
  return (
    <div className={cn('@container', className)}>
      <ol className="flex flex-col divide-y-3 divide-foreground border-3 border-foreground @min-[440px]:flex-row @min-[440px]:divide-x-3 @min-[440px]:divide-y-0">
        {steps.map((s) => (
          <li
            key={s.label}
            aria-current={s.state === 'current' ? 'step' : undefined}
            className={cn(
              'flex min-w-0 flex-1 flex-col gap-1 p-4',
              s.state === 'done' && 'bg-accent text-accent-foreground',
              s.state === 'current' && 'bg-primary text-primary-foreground',
              s.state === 'next' && 'bg-background text-foreground'
            )}
          >
            <span className="text-[17px] leading-[1.3] font-bold">{s.label}</span>
            {s.detail && <span className="text-[15px] leading-[1.45]">{s.detail}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Side-by-side choices in one frame. For filters that are not tab panels. */
export function BlockTabs<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: React.ReactNode; count?: number }[]
  label?: string
  className?: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  // On a narrow screen the row scrolls, so bring the chosen one into view.
  React.useEffect(() => {
    const row = ref.current
    const chosen = row?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (row && chosen) row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2
  }, [value])
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={cn('scrollbar-thin relative flex w-fit max-w-full divide-x-3 divide-foreground overflow-x-auto border-3 border-foreground bg-background text-foreground', className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-12 px-4 py-2 text-[17px] sm:px-5 leading-[1.3] font-bold whitespace-nowrap focus-visible:underline focus-visible:outline-none',
            value === o.value ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
          )}
        >
          {o.label}
          {o.count !== undefined && ` ${o.count}`}
        </button>
      ))}
    </div>
  )
}

/** Stands in for a photo until RUPP supplies one. */
export function PhotoPlaceholder({ label = 'Photo', className }: { label?: string; className?: string }) {
  return (
    <div className={cn('flex h-[200px] w-full items-center justify-center bg-accent text-accent-foreground', className)}>
      <span className="text-[15px] leading-[1.3] font-bold">{label}</span>
    </div>
  )
}

/** Nothing here yet: a dashed frame with a heading, one line and a way forward. */
export function Empty({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-start gap-3 border-3 border-dashed border-foreground p-6 md:p-10', className)}>
      <h3 className="display-s">{title}</h3>
      {description && <p className="max-w-[560px] text-[17px]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Initials for an avatar block. */
export function initials(name: string | null | undefined) {
  if (!name) return '?'
  const parts = name.replace(/^(dr|prof|mr|mrs|ms|miss)\.?\s+/i, '').trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

/** A framed card with a heading and an optional action beside it. */
export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: React.ReactNode
  action?: React.ReactNode
  className?: string
  children?: React.ReactNode
}) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-4 border-6 border-foreground bg-card p-5 md:p-6', className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="display-s min-w-0 break-words">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Avatar with a name and one line under it. */
export function Person({
  name,
  avatar,
  detail,
  onClick,
  className,
}: {
  name: string
  avatar?: string | null
  detail?: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  const body = (
    <>
      <Avatar>
        <AvatarImage src={avatar || undefined} alt="" />
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <span className="flex min-w-0 flex-col">
        <span className={cn('text-[17px] leading-[1.3] font-bold break-words', onClick && 'group-hover:underline')}>{name}</span>
        {detail && <span className="text-[15px] leading-[1.45] break-words">{detail}</span>}
      </span>
    </>
  )
  const box = cn('flex min-w-0 items-center gap-3 text-left', className)
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(box, 'group')}>{body}</button>
  ) : (
    <div className={box}>{body}</div>
  )
}

/** Rows between thick rules. On phones each row becomes a framed block. */
export function BlockTable({
  columns,
  rows,
  className,
}: {
  /** `width` is a CSS grid track such as '2fr' or '120px'. */
  columns: { label: string; width?: string }[]
  rows: { key: string; cells: React.ReactNode[] }[]
  className?: string
}) {
  const grid = { '--cols': columns.map((c) => (c.width?.endsWith('px') ? c.width : `minmax(0,${c.width ?? '1fr'})`)).join(' ') } as React.CSSProperties
  return (
    <div role="table" style={grid} className={cn('flex flex-col gap-3 lg:gap-0 lg:divide-y-3 lg:divide-foreground lg:border-y-3 lg:border-foreground', className)}>
      <div role="row" className="hidden gap-4 py-2 text-[15px] font-bold lg:grid lg:grid-cols-(--cols)">
        {columns.map((c, i) => <span role="columnheader" key={i}>{c.label}</span>)}
      </div>
      {rows.map((r) => (
        <div
          role="row"
          key={r.key}
          className="flex flex-col gap-2 border-3 border-foreground p-4 text-[17px] lg:grid lg:grid-cols-(--cols) lg:items-center lg:gap-4 lg:border-x-0 lg:border-t-3 lg:border-b-0 lg:px-0 lg:py-3"
        >
          {r.cells.map((cell, i) => (
            <div role="cell" key={i} className="min-w-0 break-words">{cell}</div>
          ))}
        </div>
      ))}
    </div>
  )
}

/** One message: theirs in a white frame on the left, yours in black on the right. */
export function Bubble({ mine, meta, children, onClick }: { mine?: boolean; meta: React.ReactNode; children: React.ReactNode; onClick?: () => void }) {
  const box = cn(
    'flex w-fit max-w-[88%] flex-col gap-1 border-3 border-foreground px-4 py-3 text-left text-[17px]',
    mine ? 'self-end bg-primary text-primary-foreground' : 'self-start bg-background text-foreground'
  )
  const body = (
    <>
      <span className="text-[15px] leading-[1.3] font-bold">{meta}</span>
      <span className="line-clamp-3 break-words">{children}</span>
    </>
  )
  return onClick ? <button type="button" onClick={onClick} className={box}>{body}</button> : <div className={box}>{body}</div>
}

/** Placeholder rows while data loads. */
export function Loading({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('flex flex-col gap-3', className)}>
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="h-16 animate-shimmer border-3 border-foreground" />)}
    </div>
  )
}

/** A form control with its label, and the error or hint under it. */
export function Field({
  id,
  label,
  error,
  hint,
  className,
  children,
}: {
  id: string
  label: React.ReactNode
  error?: string
  hint?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p role="alert" className="text-[15px] font-bold">{error}</p> : hint && <p className="text-[15px]">{hint}</p>}
    </div>
  )
}
