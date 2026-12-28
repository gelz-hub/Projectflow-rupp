import { addDays, differenceInCalendarDays, format, isToday, isYesterday } from 'date-fns'

/* ---------- Days in Cambodia, for the server ---------- */
/* A server's own clock is often in UTC, so days are counted for Phnom Penh. */

const DAY_MS = 86_400_000
const CAMPUS_TIME_ZONE = 'Asia/Phnom_Penh'
const CAMPUS_OFFSET_MS = 7 * 3_600_000 // Cambodia has no daylight saving time.

/** A number for each day in Cambodia, so two days can be compared or subtracted. */
export const campusDay = (d: Date) => Math.floor((d.getTime() + CAMPUS_OFFSET_MS) / DAY_MS)

/** Midnight in Cambodia at the start of this day. */
export const startOfCampusDay = (d: Date) => new Date(campusDay(d) * DAY_MS - CAMPUS_OFFSET_MS)

/** "Friday 8 January" */
export function campusDayLabel(d: Date): string {
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: CAMPUS_TIME_ZONE, ...options }).format(d)
  return `${part({ weekday: 'long' })} ${part({ day: 'numeric' })} ${part({ month: 'long' })}`
}

/** "14:30" */
export const campusTimeLabel = (d: Date) => new Intl.DateTimeFormat('en-GB', { timeZone: CAMPUS_TIME_ZONE, hour: '2-digit', minute: '2-digit' }).format(d)

/* ---------- Dates on a screen ---------- */

/** A day from now in the form a date input wants, on this computer's calendar. */
export const dayFromNow = (days: number) => format(addDays(new Date(), days), 'yyyy-MM-dd')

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
