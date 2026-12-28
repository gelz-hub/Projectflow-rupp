import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { campusDayLabel, campusTimeLabel } from '@/lib/dates'
import { notify } from '@/lib/notify'
import { nextStudentReminder, normalizeStage, waitingDays } from '@/lib/proposal-workflow'

const ADMIN_GAP_MS = 24 * 60 * 60 * 1000

/**
 * POST /api/proposals/[id]/remind: asks the supervisor to decide. Sent by the
 * student who wrote the proposal (every 3 days) or by an admin (once a day).
 * Each reminder is saved in the proposal's history, which also sets the limit:
 * a supervisor who clears their notifications does not reset it.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['STUDENT', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity
  const student = identity.role === 'STUDENT'

  const { id } = await params
  const proposal = await db.proposal.findUnique({ where: { id } })
  if (!proposal || (student && proposal.studentId !== identity.userId)) {
    return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })
  }
  if (normalizeStage(proposal.stage) !== 'SUPERVISOR_REVIEW') {
    return NextResponse.json({ error: 'This proposal is not waiting for a decision' }, { status: 400 })
  }
  if (!proposal.supervisorId) {
    return NextResponse.json({ error: 'This proposal has no supervisor to remind' }, { status: 400 })
  }

  const action = student ? 'STUDENT_REMIND' : 'ADMIN_REMIND'
  const last = await db.proposalReview.findFirst({ where: { proposalId: id, action }, orderBy: { createdAt: 'desc' } })
  const next = student ? nextStudentReminder(proposal, last?.createdAt) : new Date((last?.createdAt.getTime() ?? 0) + ADMIN_GAP_MS)
  if (next.getTime() > Date.now()) {
    return NextResponse.json({ error: `You can send the next reminder on ${campusDayLabel(next)} at ${campusTimeLabel(next)}` }, { status: 409 })
  }

  const sender = await db.user.findUnique({ where: { id: identity.userId } })
  const senderName = sender?.name || (student ? proposal.studentName : 'Administrator')
  const days = waitingDays(proposal)
  // The history and the notification belong together: no reminder is counted that was not sent.
  const review = await db.proposalReview.create({
    data: { proposalId: id, stage: 'SUPERVISOR_REVIEW', action, reviewerId: identity.userId, reviewerName: senderName },
  })
  try {
    await notify({
      recipientId: proposal.supervisorId,
      actorId: identity.userId,
      actorName: senderName,
      actorAvatar: sender?.avatar,
      message: student
        ? `is waiting for your decision on the proposal "${proposal.title}", sent ${days} days ago.`
        : `is waiting for your decision on the proposal "${proposal.title}" by ${proposal.studentName}`,
      type: 'APPROVAL',
      priority: 'IMPORTANT',
      link: '/proposals',
    })
  } catch (err) {
    console.error('[proposals] reminder failed:', err)
    await db.proposalReview.delete({ where: { id: review.id } }).catch(() => {})
    return NextResponse.json({ error: 'Please try again' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
