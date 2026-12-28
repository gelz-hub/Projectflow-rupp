import { differenceInCalendarDays, format, isToday, isYesterday } from 'date-fns'

/** Whole days from today: negative when the date has passed. */
export function daysUntil(date: string | Date): number {
  return differenceInCalendarDays(new Date(date), new Date())
}

/** "Due today", "4 days left" or "3 days late". */
export function dueLabel(date: string | Date): string {
  const days = daysUntil(date)
  if (days === 0) return 'Due today'
  const n = Math.abs(days)
  return `${n} ${n === 1 ? 'day' : 'days'} ${days > 0 ? 'left' : 'late'}`
}

/** "10:00 to 10:30" */
export function timeRange(start: string | Date, minutes: number): string {
  const from = new Date(start)
  return `${format(from, 'HH:mm')} to ${format(new Date(from.getTime() + minutes * 60_000), 'HH:mm')}`
}

/** Time today, "Yesterday", or the day and month. */
export function shortWhen(date: string | Date | null | undefined): string {
  if (!date) return ''
  const d = new Date(date)
  if (isToday(d)) return format(d, 'HH:mm')
  if (isYesterday(d)) return 'Yesterday'
  return format(d, d.getFullYear() === new Date().getFullYear() ? 'd MMM' : 'd MMM yyyy')
}
