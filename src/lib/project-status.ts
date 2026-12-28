import type { Prisma } from '@prisma/client'
import { campusDay, startOfCampusDay } from '@/lib/dates'

/* ------------------------------------------------------------------ */
/* "Overdue" is worked out from the deadline each time a project is    */
/* read. Nobody sets it, and moving the deadline or finishing the      */
/* project takes it away again.                                        */
/* ------------------------------------------------------------------ */

/** The statuses a person can choose. */
export const CHOSEN_STATUSES = ['IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED']

/** Older rows still say OVERDUE, from when it was set by hand. */
const chosenStatus = (saved: string) => (saved === 'OVERDUE' ? 'IN_PROGRESS' : saved)

/** An unfinished project is overdue from the day after its deadline. */
export function projectStatus(p: { status: string; deadline: Date }, now = new Date()): string {
  if (p.status !== 'COMPLETED' && campusDay(p.deadline) < campusDay(now)) return 'OVERDUE'
  return chosenStatus(p.status)
}

/** A project as the API sends it: the status to show, and the one that was chosen for the edit form. */
export function withStatus<T extends { status: string; deadline: Date }>(p: T, now = new Date()) {
  return { ...p, status: projectStatus(p, now), chosenStatus: chosenStatus(p.status) }
}

/** Finds the projects that `projectStatus` would give this status. */
export function statusWhere(status: string, now = new Date()): Prisma.ProjectWhereInput {
  const today = startOfCampusDay(now)
  if (status === 'COMPLETED') return { status }
  if (status === 'OVERDUE') return { status: { not: 'COMPLETED' }, deadline: { lt: today } }
  return { status: status === 'IN_PROGRESS' ? { in: ['IN_PROGRESS', 'OVERDUE'] } : status, deadline: { gte: today } }
}
