/* ------------------------------------------------------------------ */
/* Proposal workflow rules, shared by the API and the screens.         */
/*                                                                     */
/*   DRAFT -> SUPERVISOR_REVIEW -> APPROVED | REJECTED                 */
/*                  |      ^                                           */
/*                  v      |                                           */
/*             CHANGES_REQUESTED (the student edits and sends again)   */
/*                                                                     */
/* The supervisor's decision is final. Admins can read proposals and   */
/* remind a supervisor, but never approve or reject: the person who    */
/* judges the work must be the one who follows it.                     */
/* ------------------------------------------------------------------ */

export type ProposalStage = 'DRAFT' | 'SUPERVISOR_REVIEW' | 'CHANGES_REQUESTED' | 'APPROVED' | 'REJECTED'

export type ProposalAction = 'SUBMIT' | 'SUPERVISOR_REQUEST_CHANGES' | 'SUPERVISOR_APPROVE' | 'SUPERVISOR_REJECT'

export const PROPOSAL_TRANSITIONS: Record<ProposalAction, { from: ProposalStage[]; to: ProposalStage; role: 'STUDENT' | 'SUPERVISOR' }> = {
  SUBMIT: { from: ['DRAFT', 'CHANGES_REQUESTED'], to: 'SUPERVISOR_REVIEW', role: 'STUDENT' },
  SUPERVISOR_REQUEST_CHANGES: { from: ['SUPERVISOR_REVIEW'], to: 'CHANGES_REQUESTED', role: 'SUPERVISOR' },
  SUPERVISOR_APPROVE: { from: ['SUPERVISOR_REVIEW'], to: 'APPROVED', role: 'SUPERVISOR' },
  SUPERVISOR_REJECT: { from: ['SUPERVISOR_REVIEW'], to: 'REJECTED', role: 'SUPERVISOR' },
}

/** The student can change the words and the file only in these stages. */
export function canEditProposal(stage: string): boolean {
  return stage === 'DRAFT' || stage === 'CHANGES_REQUESTED'
}

/**
 * Stage values that older rows may still hold, and what they mean now.
 * ADMIN_REVIEW was only ever reached after the supervisor had approved, so
 * those proposals count as approved. SUBMITTED means nobody has decided yet.
 * Rows are translated when read, so no data has to be rewritten.
 */
const LEGACY_STAGES: Record<string, ProposalStage> = {
  ADMIN_REVIEW: 'APPROVED',
  SUBMITTED: 'SUPERVISOR_REVIEW',
}

export function normalizeStage(stage: string): string {
  return LEGACY_STAGES[stage] ?? stage
}

/** Every stored value that means `stage`, for use in a database filter. */
export function storedStagesFor(stage: string): string[] {
  const current = normalizeStage(stage)
  return [current, ...Object.keys(LEGACY_STAGES).filter((s) => LEGACY_STAGES[s] === current)]
}

export const PROPOSAL_STAGE_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  SUPERVISOR_REVIEW: 'Waiting for supervisor',
  CHANGES_REQUESTED: 'Needs changes',
  APPROVED: 'Approved',
  REJECTED: 'Not approved',
}

/** How each stage is drawn (see Status in components/blocks). */
export const PROPOSAL_STAGE_TONES: Record<string, 'good' | 'waiting' | 'action' | 'draft'> = {
  DRAFT: 'draft',
  SUPERVISOR_REVIEW: 'waiting',
  CHANGES_REQUESTED: 'action',
  APPROVED: 'good',
  REJECTED: 'action',
}

/** ADMIN_* actions can no longer happen; the labels keep old timelines readable. */
export const PROPOSAL_ACTION_LABELS: Record<string, string> = {
  SUBMIT: 'Sent to the supervisor',
  SUPERVISOR_REQUEST_CHANGES: 'Supervisor asked for changes',
  SUPERVISOR_APPROVE: 'Approved by supervisor',
  SUPERVISOR_REJECT: 'Not approved by supervisor',
  STUDENT_REMIND: 'Reminder sent to the supervisor',
  ADMIN_REMIND: 'Reminder sent by the admin office',
  ADMIN_APPROVE: 'Approved by admin',
  ADMIN_REJECT: 'Not approved by admin',
}

export interface ProposalVersion {
  number: number
  /** Null while the student is still working on it. */
  sentAt: string | null
  stage: string
}

/** Every time the proposal was sent, and what the supervisor answered. */
export function proposalVersions(stage: string, reviews: { action: string; createdAt: string }[]): ProposalVersion[] {
  const versions: ProposalVersion[] = []
  for (const r of reviews) {
    if (r.action === 'SUBMIT') versions.push({ number: versions.length + 1, sentAt: r.createdAt, stage: 'SUPERVISOR_REVIEW' })
    else if (r.action === 'SUPERVISOR_REQUEST_CHANGES' && versions.length > 0) versions[versions.length - 1].stage = 'CHANGES_REQUESTED'
  }
  if (canEditProposal(stage)) versions.push({ number: versions.length + 1, sentAt: null, stage: 'DRAFT' })
  else if (versions.length > 0) versions[versions.length - 1].stage = stage
  return versions
}

const DAY_MS = 24 * 60 * 60 * 1000

type Waitable = { submittedAt: string | Date | null; createdAt: string | Date }

export function waitingSince(p: Waitable): number {
  return new Date(p.submittedAt ?? p.createdAt).getTime()
}

/** From this many days on, a waiting proposal counts as late. */
export const LATE_DECISION_DAYS = 5

export function waitingDays(p: Waitable, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - waitingSince(p)) / DAY_MS))
}

/** Days a student waits after sending, and after each reminder, before the next one. */
export const STUDENT_REMINDER_DAYS = 3

export function nextStudentReminder(p: Waitable, lastReminder?: string | Date | null): Date {
  const from = Math.max(waitingSince(p), lastReminder ? new Date(lastReminder).getTime() : 0)
  return new Date(from + STUDENT_REMINDER_DAYS * DAY_MS)
}

export function waitingLabel(p: Waitable, now: number = Date.now()): string {
  const days = waitingDays(p, now)
  if (days === 0) return 'Sent today'
  return `Waiting ${days} ${days === 1 ? 'day' : 'days'}`
}

/** Waiting proposals first, longest wait at the top; the rest keep their order. */
export function sortWaitingFirst<T extends Waitable & { stage: string }>(items: T[]): T[] {
  const waiting = items.filter((p) => p.stage === 'SUPERVISOR_REVIEW')
  const others = items.filter((p) => p.stage !== 'SUPERVISOR_REVIEW')
  return [...waiting.sort((a, b) => waitingSince(a) - waitingSince(b)), ...others]
}
