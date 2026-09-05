'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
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

/** SVG circular progress ring */
export function ProgressRing({
  value,
  size = 64,
  stroke = 6,
  className,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  className?: string
  label?: React.ReactNode
}) {
  const radius = (size - stroke) / 2
  const circ = 2 * Math.PI * radius
  const offset = circ - (value / 100) * circ
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-muted opacity-20" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="text-primary transition-all duration-700 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold">
        {label ?? `${value}%`}
      </span>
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
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Status pill with semantic colors */
export function StatusPill({ status, className }: { status: string; className?: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    IN_PROGRESS: { label: 'In Progress', cls: 'bg-info/15 text-info' },
    UNDER_REVIEW: { label: 'Under Review', cls: 'bg-warning/15 text-warning' },
    COMPLETED: { label: 'Completed', cls: 'bg-success/15 text-success' },
    OVERDUE: { label: 'Overdue', cls: 'bg-destructive/15 text-destructive' },
    SCHEDULED: { label: 'Scheduled', cls: 'bg-info/15 text-info' },
  }
  const entry = map[status] ?? { label: status, cls: 'bg-muted text-muted-foreground' }
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', entry.cls, className)}>
      {entry.label}
    </span>
  )
}

/** Image with skeleton loader */
export function SmartImage({
  src,
  alt,
  className,
  imgClassName,
}: {
  src: string
  alt: string
  className?: string
  imgClassName?: string
}) {
  const [loaded, setLoaded] = React.useState(false)
  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      {!loaded && <div className="absolute inset-0 animate-shimmer" />}
      { }
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        className={cn(
          'h-full w-full object-cover transition-all duration-500',
          loaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105',
          imgClassName
        )}
      />
    </div>
  )
}

/** Empty state component with friendly SVG illustration */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: {
  title: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center p-10 rounded-xl border border-dashed', className)}>
      <div className="mb-4 text-muted-foreground/40">
        {icon ?? (
          <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
            <rect x="12" y="18" width="56" height="44" rx="8" stroke="currentColor" strokeWidth="2" />
            <path d="M12 30h56" stroke="currentColor" strokeWidth="2" />
            <circle cx="20" cy="24" r="2" fill="currentColor" />
            <circle cx="28" cy="24" r="2" fill="currentColor" />
            <path d="M28 44h24M28 52h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1 text-sm text-muted-foreground max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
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
    <div className="flex items-center -space-x-2">
      {visible.map((m, i) => (
        <Avatar key={i} className="size-7 border-2 border-background">
          {m.avatar ? <AvatarImage src={m.avatar} alt={m.name} /> : null}
          <AvatarFallback className="text-[10px]">
            {m.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
          </AvatarFallback>
        </Avatar>
      ))}
      {overflow > 0 && (
        <div className="size-7 rounded-full border-2 border-background bg-muted text-[10px] font-medium flex items-center justify-center">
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
      {eyebrow && (
        <div className={cn('inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3', align === 'center' && 'justify-center')}>
          <span className="h-1 w-1 rounded-full bg-primary" />
          {eyebrow}
        </div>
      )}
      <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">{title}</h2>
      {description && <p className="mt-3 text-muted-foreground text-base sm:text-lg">{description}</p>}
    </div>
  )
}
