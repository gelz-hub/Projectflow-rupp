import { campusDay } from '@/lib/dates'

/* ------------------------------------------------------------------ */
/* Progress reports: how often they are due, and which one is open.    */
/* Shared by the server and the screens, so nothing here reads the     */
/* database. Every due date is midnight UTC of its day, which is the   */
/* same calendar day in Cambodia.                                      */
/* ------------------------------------------------------------------ */

export type ReportEvery = 'WEEKLY' | 'MONTHLY' | 'SEMESTER'

export const REPORT_EVERY: Record<ReportEvery, string> = {
  WEEKLY: 'Every week',
  MONTHLY: 'Every month',
  SEMESTER: 'Once a semester',
}
export const isReportEvery = (value: unknown): value is ReportEvery => typeof value === 'string' && Object.hasOwn(REPORT_EVERY, value)

/** WEEKLY_REPORT is what reports were called before they had text. */
export const REPORT_TYPES = ['PROGRESS_REPORT', 'WEEKLY_REPORT']

export const MAX_REPORT_TEXT = 5000

/** The due date `n` periods after the first. The 31st becomes the last day of a shorter month. */
function dueDate(first: Date, every: ReportEvery, n: number): Date {
  if (every === 'WEEKLY') return new Date(first.getTime() + n * 7 * 86_400_000)
  const year = first.getUTCFullYear()
  const month = first.getUTCMonth() + n
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month, Math.min(first.getUTCDate(), lastDay)))
}

/** The last due date before today, the first one from today on, and the one after that. */
export function dueDates(first: Date, every: ReportEvery, now = new Date()): { previous: Date | null; next: Date | null; following: Date | null } {
  const today = campusDay(now)
  if (every === 'SEMESTER') return campusDay(first) < today ? { previous: first, next: null, following: null } : { previous: null, next: first, following: null }
  // Start a little early, then step to the first date that has not passed.
  const daysPast = today - campusDay(first)
  let n = Math.max(0, Math.floor(daysPast / (every === 'WEEKLY' ? 7 : 31)) - 1)
  while (campusDay(dueDate(first, every, n)) < today) n++
  return { previous: n > 0 ? dueDate(first, every, n - 1) : null, next: dueDate(first, every, n), following: dueDate(first, every, n + 1) }
}

export type ReportState =
  /** A report can be written now. dueAt is null when the supervisor chose no schedule. */
  | { kind: 'open'; dueAt: string | null; late: boolean }
  /** Everything due is sent. nextDue is null when the supervisor still has to set a date. */
  | { kind: 'sent'; nextDue: string | null }
  /** The project is finished. */
  | { kind: 'closed' }

/**
 * The report a student should write now. A missed report stays open until the
 * next due date has passed too, so a student never faces a pile of old ones.
 */
export function reportState(
  project: { reportEvery: string | null; reportDueAt: Date | null; finished: boolean },
  student: { sentFor: Date[]; joinedAt: Date },
  now = new Date()
): ReportState {
  if (project.finished) return { kind: 'closed' }
  if (!isReportEvery(project.reportEvery) || !project.reportDueAt) return { kind: 'open', dueAt: null, late: false }

  const { previous, next, following } = dueDates(project.reportDueAt, project.reportEvery, now)
  const sent = new Set(student.sentFor.map(campusDay))
  if (previous && !sent.has(campusDay(previous)) && campusDay(previous) >= campusDay(student.joinedAt)) {
    return { kind: 'open', dueAt: previous.toISOString(), late: true }
  }
  if (next && !sent.has(campusDay(next))) return { kind: 'open', dueAt: next.toISOString(), late: false }
  return { kind: 'sent', nextDue: following?.toISOString() ?? null }
}

/* ---------- What GET /api/reports sends ---------- */

export interface ReportItem {
  id: string
  /** 1 for the student's first report on this project. */
  number: number
  status: string
  finished: string | null
  next: string | null
  blockers: string | null
  fileUrl: string | null
  fileName: string | null
  dueAt: string | null
  submittedAt: string
  late: boolean
  feedback: string | null
}
export type ReportDraft = Pick<ReportItem, 'finished' | 'next' | 'blockers' | 'fileUrl' | 'fileName'>

export interface StudentReports {
  student: { id: string; name: string; avatar: string | null }
  state: ReportState
  /** Only ever sent to the student who wrote it. */
  draft: ReportDraft | null
  /** Newest first. */
  reports: ReportItem[]
}
export interface ProjectReports {
  id: string
  title: string
  supervisorName: string
  finished: boolean
  reportEvery: ReportEvery | null
  /** The next date a report is due, or the last one when a semester date has passed. */
  dueAt: string | null
  students: StudentReports[]
}
