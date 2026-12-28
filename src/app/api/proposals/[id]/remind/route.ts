import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { notify } from '@/lib/notify'
import { normalizeStage } from '@/lib/proposal-workflow'

const REMINDER_GAP_MS = 24 * 60 * 60 * 1000

/* POST /api/proposals/[id]/remind — an admin asks the supervisor to decide. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const proposal = await db.proposal.findUnique({ where: { id } })
  if (!proposal) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })
  if (normalizeStage(proposal.stage) !== 'SUPERVISOR_REVIEW') {
    return NextResponse.json({ error: 'This proposal is not waiting for a decision' }, { status: 400 })
  }
  if (!proposal.supervisorId) {
    return NextResponse.json({ error: 'This proposal has no supervisor to remind' }, { status: 400 })
  }

  const message = `is waiting for your decision on the proposal "${proposal.title}" by ${proposal.studentName}`
  // One reminder a day per proposal, whichever admin sends it.
  const recent = await db.notification.findFirst({
    where: { recipientId: proposal.supervisorId, message, createdAt: { gt: new Date(Date.now() - REMINDER_GAP_MS) } },
  })
  if (recent) {
    return NextResponse.json({ error: 'A reminder was already sent in the last 24 hours' }, { status: 409 })
  }

  const admin = await db.user.findUnique({ where: { id: identity.userId } })
  await notify({
    recipientId: proposal.supervisorId,
    actorId: identity.userId,
    actorName: admin?.name || 'Administrator',
    actorAvatar: admin?.avatar,
    message,
    type: 'APPROVAL',
    priority: 'IMPORTANT',
    link: '/proposals',
  })
  return NextResponse.json({ ok: true })
}
