/* ------------------------------------------------------------------ */
/* Proposal workflow rules, shared by the API and the screens.         */
/*                                                                     */
/*   DRAFT -> SUPERVISOR_REVIEW -> APPROVED | REJECTED                 */
/*                                                                     */
/* The supervisor's decision is final. Admins can read proposals and   */
/* remind a supervisor, but never approve or reject: the person who    */
/* judges the work must be the one who follows it.                     */
/* ------------------------------------------------------------------ */

export type ProposalStage = 'DRAFT' | 'SUPERVISOR_REVIEW' | 'APPROVED' | 'REJECTED'

export type ProposalAction = 'SUBMIT' | 'SUPERVISOR_APPROVE' | 'SUPERVISOR_REJECT'

export const PROPOSAL_TRANSITIONS: Record<ProposalAction, { from: ProposalStage; to: ProposalStage; role: 'STUDENT' | 'SUPERVISOR' }> = {
  SUBMIT: { from: 'DRAFT', to: 'SUPERVISOR_REVIEW', role: 'STUDENT' },
  SUPERVISOR_APPROVE: { from: 'SUPERVISOR_REVIEW', to: 'APPROVED', role: 'SUPERVISOR' },
  SUPERVISOR_REJECT: { from: 'SUPERVISOR_REVIEW', to: 'REJECTED', role: 'SUPERVISOR' },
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
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

export const PROPOSAL_STAGE_COLORS: Record<string, string> = {
  DRAFT: 'bg-muted text-muted-foreground',
  SUPERVISOR_REVIEW: 'bg-warning/15 text-warning',
  APPROVED: 'bg-success/15 text-success',
  REJECTED: 'bg-destructive/15 text-destructive',
}

/** ADMIN_* actions can no longer happen; the labels keep old timelines readable. */
export const PROPOSAL_ACTION_LABELS: Record<string, string> = {
  SUBMIT: 'Submitted for review',
  SUPERVISOR_APPROVE: 'Approved by supervisor',
  SUPERVISOR_REJECT: 'Rejected by supervisor',
  ADMIN_APPROVE: 'Approved by admin',
  ADMIN_REJECT: 'Rejected by admin',
}

const DAY_MS = 24 * 60 * 60 * 1000

type Waitable = { submittedAt: string | Date | null; createdAt: string | Date }

export function waitingSince(p: Waitable): number {
  return new Date(p.submittedAt ?? p.createdAt).getTime()
}

export function waitingLabel(p: Waitable, now: number = Date.now()): string {
  const days = Math.max(0, Math.floor((now - waitingSince(p)) / DAY_MS))
  if (days === 0) return 'Sent today'
  return `Waiting ${days} ${days === 1 ? 'day' : 'days'}`
}

/** Waiting proposals first, longest wait at the top; the rest keep their order. */
export function sortWaitingFirst<T extends Waitable & { stage: string }>(items: T[]): T[] {
  const waiting = items.filter((p) => p.stage === 'SUPERVISOR_REVIEW')
  const others = items.filter((p) => p.stage !== 'SUPERVISOR_REVIEW')
  return [...waiting.sort((a, b) => waitingSince(a) - waitingSince(b)), ...others]
}
