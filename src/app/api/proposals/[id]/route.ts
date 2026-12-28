import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { notify } from '@/lib/notify'
import { PROPOSAL_TRANSITIONS, normalizeStage, storedStagesFor, type ProposalAction } from '@/lib/proposal-workflow'

/* ------------------------------------------------------------------ */
/* GET    /api/proposals/[id]    — detail + full review timeline       */
/* PUT    /api/proposals/[id]    — edit a DRAFT (student, own only)    */
/* DELETE /api/proposals/[id]    — delete a DRAFT (student, own only)  */
/* PATCH  /api/proposals/[id]    — stage transitions (see actions)     */
/* ------------------------------------------------------------------ */

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const item = await db.proposal.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })

  // Only the owning student, the assigned supervisor, or an admin may view
  // a proposal's detail and its full review audit trail.
  if (identity.role !== 'ADMIN' && identity.userId !== item.studentId && identity.userId !== item.supervisorId) {
    return NextResponse.json({ error: 'You do not have access to this proposal' }, { status: 403 })
  }

  const reviews = await db.proposalReview.findMany({ where: { proposalId: id }, orderBy: { createdAt: 'asc' } })
  const supervisor = item.supervisorId
    ? await db.user.findUnique({ where: { id: item.supervisorId }, select: { name: true } })
    : null
  return NextResponse.json({
    item: { ...item, stage: normalizeStage(item.stage), supervisorName: supervisor?.name ?? null },
    reviews,
  })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['STUDENT'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const existing = await db.proposal.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })
  if (existing.studentId !== identity.userId) {
    return NextResponse.json({ error: 'You can only edit your own proposal' }, { status: 403 })
  }
  if (existing.stage !== 'DRAFT') {
    return NextResponse.json({ error: 'Only a DRAFT proposal can be edited' }, { status: 400 })
  }

  const body = await req.json().catch(() => ({}))
  const { title, abstract, supervisorId, departmentId, fileUrl, fileName } = body as {
    title?: string
    abstract?: string
    supervisorId?: string
    departmentId?: string
    fileUrl?: string
    fileName?: string
  }

  const data: Record<string, unknown> = {}
  if (title !== undefined) data.title = title.trim()
  if (abstract !== undefined) data.abstract = abstract.trim()
  if (departmentId !== undefined) data.departmentId = departmentId || null
  if (fileUrl !== undefined) data.fileUrl = fileUrl || null
  if (fileName !== undefined) data.fileName = fileName || null
  if (supervisorId !== undefined) {
    if (supervisorId) {
      const sup = await db.user.findUnique({ where: { id: supervisorId } })
      if (sup?.role !== 'SUPERVISOR') return NextResponse.json({ error: 'supervisor not found' }, { status: 400 })
    }
    data.supervisorId = supervisorId || null
  }

  const item = await db.proposal.update({ where: { id }, data })
  return NextResponse.json({ item })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['STUDENT'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const existing = await db.proposal.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })
  if (existing.studentId !== identity.userId) {
    return NextResponse.json({ error: 'You can only delete your own proposal' }, { status: 403 })
  }
  if (existing.stage !== 'DRAFT') {
    return NextResponse.json({ error: 'Only a DRAFT proposal can be deleted' }, { status: 400 })
  }
  await db.proposal.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const { action, comment } = body as { action?: ProposalAction; comment?: string }

  if (!action || !Object.hasOwn(PROPOSAL_TRANSITIONS, action)) {
    return NextResponse.json({ error: 'invalid action' }, { status: 400 })
  }
  const transition = PROPOSAL_TRANSITIONS[action]

  if (identity.role !== transition.role) {
    return NextResponse.json({ error: 'You do not have permission to perform this action' }, { status: 403 })
  }

  const existing = await db.proposal.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })
  if (normalizeStage(existing.stage) !== transition.from) {
    return NextResponse.json({ error: `Proposal must be in ${transition.from} to perform ${action}` }, { status: 400 })
  }
  if (action === 'SUBMIT') {
    if (existing.studentId !== identity.userId) {
      return NextResponse.json({ error: 'You can only submit your own proposal' }, { status: 403 })
    }
    // A proposal can't enter supervisor review with no supervisor to review it.
    if (!existing.supervisorId) {
      return NextResponse.json({ error: 'Assign a supervisor before submitting the proposal' }, { status: 400 })
    }
  }
  // No null-bypass: a SUPERVISOR action requires being the assigned supervisor.
  if (transition.role === 'SUPERVISOR' && existing.supervisorId !== identity.userId) {
    return NextResponse.json({ error: 'You are not the assigned supervisor for this proposal' }, { status: 403 })
  }

  // The reviewer name is taken from the verified session, never the request body,
  // so the ProposalReview audit trail can't be spoofed.
  const reviewer = await db.user.findUnique({ where: { id: identity.userId } })
  const reviewerName = reviewer?.name || 'Unknown'

  const data: Record<string, unknown> = { stage: transition.to }
  if (action === 'SUBMIT') data.submittedAt = new Date()

  // The stage is checked again inside the update, so two decisions sent at the
  // same moment can't both be recorded.
  const item = await db.$transaction(async (tx) => {
    const { count } = await tx.proposal.updateMany({
      where: { id, stage: { in: storedStagesFor(transition.from) } },
      data,
    })
    if (count === 0) return null
    await tx.proposalReview.create({
      data: {
        proposalId: id,
        stage: transition.to,
        action,
        reviewerId: identity.userId,
        reviewerName,
        comment: comment?.trim() || null,
      },
    })
    return tx.proposal.findUnique({ where: { id } })
  })
  if (!item) {
    return NextResponse.json({ error: 'This proposal was already decided. Refresh to see the result.' }, { status: 409 })
  }

  // Tell the supervisor about a new proposal, or the student about the decision
  // (best-effort).
  try {
    const base = {
      actorId: identity.userId,
      actorName: reviewerName,
      actorAvatar: reviewer?.avatar,
      type: 'APPROVAL' as const,
      priority: (action === 'SUBMIT' ? 'NORMAL' : 'IMPORTANT') as 'IMPORTANT' | 'NORMAL',
      link: '/proposals',
    }

    if (action === 'SUBMIT') {
      await notify({ ...base, recipientId: existing.supervisorId, message: `submitted the proposal "${existing.title}" for your review` })
    } else {
      const decision = action === 'SUPERVISOR_APPROVE' ? 'approved' : 'rejected'
      await notify({ ...base, recipientId: existing.studentId, message: `${decision} your proposal "${existing.title}"` })
    }
  } catch (err) {
    console.error('[proposals] notify failed:', err)
  }

  return NextResponse.json({ item })
}
