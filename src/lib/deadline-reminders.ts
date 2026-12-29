import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import type { ServerIdentity } from '@/lib/auth-server'
import { campusDay, campusDayLabel, campusTimeLabel } from '@/lib/dates'
import type { ReportEvery } from '@/lib/reports'
import { LATE_DECISION_DAYS, storedStagesFor, waitingDays, waitingSince } from '@/lib/proposal-workflow'
import { loadReports } from '@/lib/reports-server'
import { queueTelegram } from '@/lib/telegram'

/* ------------------------------------------------------------------ */
/* Deadline reminders inside the app.                                  */
/*                                                                     */
/* They are made when a signed-in person's notifications are loaded    */
/* (the bell does this every 30 seconds), so nothing has to run in the */
/* background for the app itself. People who connected Telegram also   */
/* get them from the daily job (lib/daily-job.ts). Each reminder has a */
/* fixed id, so the database refuses a second copy.                    */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000

/** Marks reminder rows. These are archived, never deleted: see the notifications API. */
export const REMINDER_ID_PREFIX = 'reminder:'

const DEADLINE_EVENT_TYPES = ['PROJECT_DEADLINE', 'SUBMISSION_DEADLINE', 'DEFENSE']

/** Days before a deadline that get a reminder. Supervisors only hear about the last day. */
const STUDENT_DAYS = [1, 3, 7]
const SUPERVISOR_DAYS = [1]
/** A weekly report would be announced all week long with the usual days. */
const REPORT_DAYS: Record<ReportEvery, number[]> = { WEEKLY: [1], MONTHLY: [1, 3], SEMESTER: STUDENT_DAYS }

/**
 * The one reminder that fits today: 'late', '0' (due today), or the closest of
 * `days`. After a week away a person gets the newest reminder, not all of them.
 */
export function reminderStep(due: Date, now: Date, days: number[]): string | null {
  const left = campusDay(due) - campusDay(now)
  if (left < 0) return 'late'
  if (left === 0) return '0'
  const step = days.find((d) => left <= d)
  return step === undefined ? null : String(step)
}

interface DeadlineSource { key: string; title: string; plural?: boolean; due: Date; link: string; days: number[]; late: boolean }

/** Makes the reminders this person should have by now. Safe to call at any time. */
export async function createDueReminders({ userId, role }: ServerIdentity, now = new Date()): Promise<number> {
  const student = role === 'STUDENT'
  const days = student ? STUDENT_DAYS : SUPERVISOR_DAYS
  const soon = new Date(now.getTime() + 9 * DAY_MS)

  const [projects, steps, proposals, events, reporting, undecided] = await Promise.all([
    db.project.findMany({
      where: {
        archived: false,
        status: { not: 'COMPLETED' },
        deadline: { lte: soon },
        ...(student ? { members: { some: { studentId: userId } } } : { supervisorId: userId }),
      },
      select: { id: true, title: true, deadline: true },
    }),
    db.projectDeadline.findMany({
      where: {
        doneAt: null,
        dueAt: { lte: soon },
        project: { archived: false, status: { not: 'COMPLETED' }, ...(student ? { members: { some: { studentId: userId } } } : { supervisorId: userId }) },
      },
      select: { id: true, title: true, dueAt: true, project: { select: { title: true } } },
    }),
    db.proposal.findMany({
      where: { stage: 'CHANGES_REQUESTED', changesDueAt: { lte: soon }, ...(student ? { studentId: userId } : { supervisorId: userId }) },
      select: { id: true, title: true, changesDueAt: true },
    }),
    db.calendarEvent.findMany({
      where: {
        isCompleted: false,
        start: { lte: soon },
        OR: [
          { visibility: 'PERSONAL', ownerId: userId, OR: [{ type: { in: DEADLINE_EVENT_TYPES } }, { reminder: { gt: 0 }, start: { gt: now } }] },
          { visibility: 'GLOBAL', type: { in: DEADLINE_EVENT_TYPES }, start: { gte: new Date(now.getTime() - DAY_MS) } },
        ],
      },
      select: { id: true, title: true, type: true, start: true, reminder: true, visibility: true, ownerId: true },
    }),
    role === 'ADMIN' ? [] : loadReports({ userId, role }, { reportEvery: { not: null }, status: { not: 'COMPLETED' } }, now),
    role === 'SUPERVISOR'
      ? db.proposal.findMany({
          where: { supervisorId: userId, stage: { in: storedStagesFor('SUPERVISOR_REVIEW') } },
          select: { id: true, title: true, studentName: true, submittedAt: true, createdAt: true },
        })
      : [],
  ])

  const sources: DeadlineSource[] = [
    ...projects.map((p) => ({ key: `project:${p.id}`, title: `The project "${p.title}"`, due: p.deadline, link: student ? '/my-projects' : '/projects', days, late: true })),
    ...steps.map((d) => ({ key: `step:${d.id}`, title: `"${d.title}" for the project "${d.project.title}"`, due: d.dueAt, link: student ? '/my-projects' : '/projects', days, late: true })),
    ...proposals.map((p) => ({
      key: `changes:${p.id}`,
      title: student ? `Your changes to the proposal "${p.title}"` : `The changes to the proposal "${p.title}"`,
      plural: true,
      due: p.changesDueAt!,
      link: '/proposals',
      days,
      late: true,
    })),
    ...(student ? reporting : []).flatMap((p) =>
      p.students.flatMap(({ state }) =>
        state.kind === 'open' && state.dueAt
          ? [{ key: `report:${p.id}`, title: `Your progress report for "${p.title}"`, due: new Date(state.dueAt), link: '/reports', days: REPORT_DAYS[p.reportEvery!], late: true }]
          : []
      )
    ),
    ...events
      .filter((e) => DEADLINE_EVENT_TYPES.includes(e.type))
      // Nobody can tick off a university-wide date, so it never counts as late.
      .map((e) => ({ key: `event:${e.id}`, title: `"${e.title}"`, due: e.start, link: '/calendar', days: STUDENT_DAYS, late: e.visibility === 'PERSONAL' })),
  ]

  const rows: Prisma.NotificationCreateManyInput[] = []
  const add = (key: string, message: string, priority: string, link: string) =>
    rows.push({ id: `${REMINDER_ID_PREFIX}${userId}:${key}`, recipientId: userId, actorName: 'Deadline', message, type: 'DEADLINE', priority, link })

  for (const s of sources) {
    const step = reminderStep(s.due, now, s.days)
    if (!step || (step === 'late' && !s.late)) continue
    // The date is written out because the message is read later than it is made.
    const verb = step === 'late' ? (s.plural ? 'were' : 'was') : s.plural ? 'are' : 'is'
    const message = `${s.title} ${verb} due on ${campusDayLabel(s.due)}.${step === 'late' ? (s.plural ? ' They are late.' : ' It is late.') : ''}`
    // The day is part of the key, so a moved deadline gets its own reminders.
    add(`${s.key}:${campusDay(s.due)}:${step}`, message, step === '7' ? 'NORMAL' : step === '3' ? 'IMPORTANT' : 'URGENT', s.link)
  }

  // Supervisors hear once about each date that passed without every report.
  for (const p of student ? [] : reporting) {
    const late = p.students.flatMap(({ state }) => (state.kind === 'open' && state.late && state.dueAt ? [state.dueAt] : []))
    if (late.length === 0) continue
    const due = new Date(late[0])
    const who = late.length === 1 ? '1 student has' : `${late.length} students have`
    add(`report:${p.id}:${campusDay(due)}:late`, `${who} not sent the progress report for "${p.title}" that was due on ${campusDayLabel(due)}.`, 'IMPORTANT', '/reports')
  }

  // Once for each time a proposal was sent, when the decision is late.
  for (const p of undecided) {
    const days = waitingDays(p, now.getTime())
    if (days < LATE_DECISION_DAYS) continue
    add(`waiting:${p.id}:${waitingSince(p)}`, `The proposal "${p.title}" by ${p.studentName} has waited ${days} days for your decision.`, 'IMPORTANT', '/proposals')
  }

  // "Remind me 15 minutes before", chosen by the owner in the calendar.
  for (const e of events) {
    if (e.visibility !== 'PERSONAL' || !e.reminder || e.start <= now) continue
    if (e.start.getTime() - e.reminder * 60_000 > now.getTime()) continue
    add(`event:${e.id}:${e.start.getTime()}:before`, `"${e.title}" starts at ${campusTimeLabel(e.start)} on ${campusDayLabel(e.start)}.`, 'IMPORTANT', '/calendar')
  }

  if (rows.length === 0) return 0
  return (await db.notification.createMany({ data: rows, skipDuplicates: true })).count
}

const CHECK_GAP_MS = 60_000
const lastCheck = new Map<string, number>()

/** For the notifications API: at most one check a minute for each person, and never an error. */
export async function refreshReminders(identity: ServerIdentity) {
  const now = Date.now()
  if (now - (lastCheck.get(identity.userId) ?? 0) < CHECK_GAP_MS) return
  lastCheck.set(identity.userId, now)
  try {
    if ((await createDueReminders(identity)) > 0) queueTelegram([identity.userId])
  } catch (err) {
    lastCheck.delete(identity.userId)
    console.error('[reminders] failed:', err)
  }
}
