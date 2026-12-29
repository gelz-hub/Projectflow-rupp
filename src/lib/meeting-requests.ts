import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { meetingPeople, type MeetingPerson } from '@/lib/meeting-people'

/* ------------------------------------------------------------------ */
/* Meeting requests: a student asks, the supervisor answers.           */
/*                                                                     */
/*   REQUESTED -> SCHEDULED (accepted, now a normal meeting)           */
/*       |    \-> DECLINED                                             */
/*       \-> REQUESTED with another time, and the other person answers */
/*                                                                     */
/* A request is a Meeting row that nobody has agreed to yet. In its    */
/* people, YES is the person who proposed the time and INVITED is the  */
/* person who has to answer. The meetings API hides these rows, so a   */
/* request never shows up as a real meeting.                           */
/* ------------------------------------------------------------------ */

export const REQUEST_STATUSES = ['REQUESTED', 'DECLINED']

export const isRequest = (status: string) => REQUEST_STATUSES.includes(status)

/** The supervisors a student works with: their own first, then those of their projects and proposals. */
export async function supervisorsOf(studentId: string) {
  const [student, projects, proposals] = await Promise.all([
    db.user.findUnique({ where: { id: studentId }, select: { supervisorId: true } }),
    db.project.findMany({
      where: { archived: false, status: { not: 'COMPLETED' }, members: { some: { studentId } } },
      select: { supervisorId: true },
    }),
    db.proposal.findMany({ where: { studentId, stage: { not: 'REJECTED' } }, select: { supervisorId: true } }),
  ])
  const ids = [student, ...projects, ...proposals].flatMap((row) => row?.supervisorId ?? [])
  const supervisors = await db.user.findMany({
    where: { id: { in: [...new Set(ids)] }, role: 'SUPERVISOR', removedAt: null },
    select: { id: true, name: true, avatar: true },
    orderBy: { name: 'asc' },
  })
  const own = (s: { id: string }) => Number(s.id === student?.supervisorId)
  return supervisors.sort((a, b) => own(b) - own(a))
}

export interface MeetingTime { date: Date; duration: number; location: string }

/** Reads the day, length and place somebody proposes. */
export function readMeetingTime(body: Record<string, unknown>): MeetingTime | { error: string } {
  const date = new Date(typeof body.date === 'string' ? body.date : '')
  if (isNaN(date.getTime())) return { error: 'Choose a day and a time' }
  if (date.getTime() <= Date.now()) return { error: 'Choose a time in the future' }
  const duration = Number(body.duration)
  if (!Number.isInteger(duration) || duration < 5 || duration > 480) return { error: 'The length must be between 5 minutes and 8 hours' }
  const location = typeof body.location === 'string' ? body.location.trim() : ''
  if (!location || location.length > 200) return { error: 'Write where you meet, in at most 200 letters' }
  return { date, duration, location }
}

/** The same two people, where `proposerId` agrees to the time and the other one has to answer. */
export const proposedBy = (people: MeetingPerson[], proposerId: string): string =>
  JSON.stringify(people.map((p) => ({ ...p, rsvp: p.id === proposerId ? 'YES' : 'INVITED' })))

type MeetingRow = Prisma.MeetingGetPayload<object>

/** What one of the two people sees of a request. */
export function requestFor(userId: string, m: MeetingRow) {
  const people = meetingPeople(m.participants)
  const other = people.find((p) => p.id !== userId)
  return {
    id: m.id,
    title: m.title,
    date: m.date,
    duration: m.duration,
    location: m.location,
    status: m.status,
    createdAt: m.createdAt,
    yourTurn: m.status === 'REQUESTED' && people.some((p) => p.id === userId && p.rsvp === 'INVITED'),
    other: { name: other?.name ?? 'Somebody', avatar: other?.avatar ?? null },
    /** Why the supervisor said no. */
    answer: m.status === 'DECLINED' ? m.notes : null,
  }
}
