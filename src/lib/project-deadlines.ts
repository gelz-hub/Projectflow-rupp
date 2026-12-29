import { campusDay } from '@/lib/dates'

/* The deadlines of one project, on the way to its final one. Shared by the server and the screens. */

export const MAX_DEADLINES = 50
export const MAX_DEADLINE_TITLE = 100

/** What GET /api/projects/[id]/deadlines sends, the nearest first. */
export interface DeadlineItem { id: string; title: string; dueAt: string; doneAt: string | null }

export function checkDeadlineTitle(value: unknown): string | { error: string } {
  const title = typeof value === 'string' ? value.trim() : ''
  if (!title) return { error: 'Write what is due' }
  return title.length > MAX_DEADLINE_TITLE ? { error: `Keep it under ${MAX_DEADLINE_TITLE} characters` } : title
}

/** A day from a date input, as midnight UTC. It has to be today or later. */
export function checkDeadlineDay(value: unknown, now = new Date()): Date | { error: string } {
  const day = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : null
  // The last check catches days that do not exist, such as 31 February.
  if (!day || isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) return { error: 'Choose the day it is due' }
  return campusDay(day) < campusDay(now) ? { error: 'Choose today or a later day' } : day
}
