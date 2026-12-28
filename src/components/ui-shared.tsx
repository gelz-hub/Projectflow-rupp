'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Empty, PhotoPlaceholder, Status, initials, type StatusTone } from '@/components/blocks'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'

/** Animated counter that counts up on mount / scroll into view */
export function AnimatedCounter({
  value,
  duration = 700,
  className,
  suffix = '',
  prefix = '',
  decimals = 0,
}: {
  value: number
  duration?: number
  className?: string
  suffix?: string
  prefix?: string
  decimals?: number
}) {
  const [display, setDisplay] = React.useState(0)
  const ref = React.useRef<HTMLSpanElement>(null)
  // `revealed` gates only the *first* count-up (waiting for scroll-into-view);
  // `displayRef` tracks the live animated value synchronously across rAF
  // frames so a later `value` change (e.g. real data replacing an initial 0
  // once a fetch resolves) animates from wherever the counter currently is,
  // instead of being silently dropped by a "run once" latch.
  const revealed = React.useRef(false)
  const displayRef = React.useRef(0)
  const frameRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    if (!ref.current) return
    const el = ref.current

    const animateTo = (target: number) => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      const from = displayRef.current
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min((now - start) / duration, 1)
        const eased = 1 - Math.pow(1 - t, 3)
        const next = from + (target - from) * eased
        displayRef.current = next
        setDisplay(next)
        if (t < 1) {
          frameRef.current = requestAnimationFrame(step)
        } else {
          displayRef.current = target
          setDisplay(target)
          frameRef.current = null
        }
      }
      frameRef.current = requestAnimationFrame(step)
    }

    // Already on screen from an earlier reveal — animate straight to the
    // new value instead of waiting to re-enter the viewport.
    if (revealed.current) {
      if (displayRef.current !== value) animateTo(value)
      return
    }

    const reveal = () => {
      if (revealed.current) return
      revealed.current = true
      animateTo(value)
    }
    // Try IntersectionObserver, but also fall back to a timeout in case IO
    // doesn't fire (headless browsers, backgrounded tabs).
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) reveal()
      },
      { threshold: 0.1 }
    )
    io.observe(el)
    const fallback = setTimeout(reveal, 600)
    return () => {
      io.disconnect()
      clearTimeout(fallback)
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
  }, [value, duration])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  )
}

/** Progress as a filled block. `size` keeps the old ring's footprint. */
export function ProgressRing({
  value,
  size = 64,
  className,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  className?: string
  label?: React.ReactNode
}) {
  const box = Math.max(size, 56)
  const filled = Math.max(0, Math.min(100, value))
  return (
    <div
      role="img"
      aria-label={`${value}%`}
      className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden border-3 border-foreground bg-background', className)}
      style={{ width: box, height: box }}
    >
      <div className="absolute inset-x-0 bottom-0 bg-accent transition-[height] duration-700" style={{ height: `${filled}%` }} />
      <span className="relative text-[15px] font-bold text-foreground">{label ?? `${value}%`}</span>
    </div>
  )
}

/** Sparkline (mini line chart) */
export function Sparkline({
  data,
  width = 80,
  height = 28,
  className,
  color = 'currentColor',
}: {
  data: number[]
  width?: number
  height?: number
  className?: string
  color?: string
}) {
  if (!data.length) return null
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width
      const y = height - ((v - min) / range) * height
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
  return (
    <svg width={width} height={height} className={className} style={{ color }}>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="miter" />
    </svg>
  )
}

const STATUS: Record<string, { label: string; tone: StatusTone }> = {
  IN_PROGRESS: { label: 'In progress', tone: 'waiting' },
  UNDER_REVIEW: { label: 'Under review', tone: 'waiting' },
  COMPLETED: { label: 'Completed', tone: 'good' },
  OVERDUE: { label: 'Overdue', tone: 'action' },
  SCHEDULED: { label: 'Scheduled', tone: 'waiting' },
}

/** Status label for project and meeting states */
export function StatusPill({ status, className }: { status: string; className?: string }) {
  const entry = STATUS[status] ?? { label: status.replace(/_/g, ' ').toLowerCase(), tone: 'waiting' as const }
  return <Status tone={entry.tone} className={className}>{entry.label}</Status>
}

/** Image that falls back to the green photo block when there is no picture. */
export function SmartImage({
  src,
  alt,
  className,
  imgClassName,
}: {
  src: string | null | undefined
  alt: string
  className?: string
  imgClassName?: string
}) {
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => setFailed(false), [src])
  return (
    <div className={cn('relative overflow-hidden bg-accent', className)}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover', imgClassName)}
        />
      ) : (
        <PhotoPlaceholder className="absolute inset-0 h-full" />
      )}
    </div>
  )
}

/** Empty state: a dashed frame, a heading and a way forward */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return <Empty title={title} description={description} action={action} className={className} />
}

/** Overlapping row of member avatars with a "+N" overflow badge */
export function AvatarStack({
  members,
  max = 4,
}: {
  members: { name: string; avatar?: string | null }[]
  max?: number
}) {
  const visible = members.slice(0, max)
  const overflow = members.length - visible.length
  return (
    <div className="flex items-center -space-x-[3px]">
      {visible.map((m, i) => (
        <Avatar key={i} className="size-11">
          {m.avatar ? <AvatarImage src={m.avatar} alt={m.name} /> : null}
          <AvatarFallback>
            {initials(m.name)}
          </AvatarFallback>
        </Avatar>
      ))}
      {overflow > 0 && (
        <div className="size-11 border-3 border-foreground bg-background text-[15px] font-bold flex items-center justify-center">
          +{overflow}
        </div>
      )}
    </div>
  )
}

/** Section heading helper */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  align?: 'left' | 'center'
  className?: string
}) {
  return (
    <div className={cn(align === 'center' ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl', className)}>
      {eyebrow && <div className="mb-3 text-[15px] font-bold">{eyebrow}</div>}
      <h2 className="display-m">{title}</h2>
      {description && <p className="body-l mt-3">{description}</p>}
    </div>
  )
}
