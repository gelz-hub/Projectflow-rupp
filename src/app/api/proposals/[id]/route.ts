import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { notify } from '@/lib/notify'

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
  return NextResponse.json({ item, reviews })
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
      if (!sup) return NextResponse.json({ error: 'supervisor not found' }, { status: 400 })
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

type Action = 'SUBMIT' | 'SUPERVISOR_APPROVE' | 'SUPERVISOR_REJECT' | 'ADMIN_APPROVE' | 'ADMIN_REJECT'

const TRANSITIONS: Record<Action, { from: string; to: string; roles: string[] }> = {
  SUBMIT: { from: 'DRAFT', to: 'SUPERVISOR_REVIEW', roles: ['STUDENT'] },
  SUPERVISOR_APPROVE: { from: 'SUPERVISOR_REVIEW', to: 'ADMIN_REVIEW', roles: ['SUPERVISOR'] },
  SUPERVISOR_REJECT: { from: 'SUPERVISOR_REVIEW', to: 'REJECTED', roles: ['SUPERVISOR'] },
  ADMIN_APPROVE: { from: 'ADMIN_REVIEW', to: 'APPROVED', roles: ['ADMIN'] },
  ADMIN_REJECT: { from: 'ADMIN_REVIEW', to: 'REJECTED', roles: ['ADMIN'] },
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const { action, comment } = body as { action?: Action; comment?: string }

  if (!action || !TRANSITIONS[action]) {
    return NextResponse.json({ error: 'invalid action' }, { status: 400 })
  }
  const transition = TRANSITIONS[action]

  if (!transition.roles.includes(identity.role)) {
    return NextResponse.json({ error: 'You do not have permission to perform this action' }, { status: 403 })
  }

  const existing = await db.proposal.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })
  if (existing.stage !== transition.from) {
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
  if (action.startsWith('SUPERVISOR_') && identity.role === 'SUPERVISOR' && existing.supervisorId !== identity.userId) {
    return NextResponse.json({ error: 'You are not the assigned supervisor for this proposal' }, { status: 403 })
  }

  // The reviewer name is taken from the verified session, never the request body,
  // so the ProposalReview audit trail can't be spoofed.
  const reviewer = await db.user.findUnique({ where: { id: identity.userId } })
  const reviewerName = reviewer?.name || 'Unknown'

  const data: Record<string, unknown> = { stage: transition.to }
  if (action === 'SUBMIT') data.submittedAt = new Date()
  if (action.startsWith('ADMIN_')) data.adminReviewerId = identity.userId

  const [item] = await db.$transaction([
    db.proposal.update({ where: { id }, data }),
    db.proposalReview.create({
      data: {
        proposalId: id,
        stage: transition.to,
        action,
        reviewerId: identity.userId,
        reviewerName,
        comment: comment?.trim() || null,
      },
    }),
  ])

  // Notify the next actor in the workflow (best-effort).
  try {
    const terminal = transition.to === 'APPROVED' || transition.to === 'REJECTED'
    const base = {
      actorId: identity.userId,
      actorName: reviewerName,
      actorAvatar: reviewer?.avatar,
      type: 'APPROVAL' as const,
      priority: (terminal ? 'IMPORTANT' : 'NORMAL') as 'IMPORTANT' | 'NORMAL',
      link: '/proposals',
    }
    const stageLabel = transition.to.replace(/_/g, ' ').toLowerCase()

    if (action === 'SUBMIT' && existing.supervisorId) {
      await notify({ ...base, recipientId: existing.supervisorId, message: `submitted the proposal "${existing.title}" for your review` })
    } else if (action === 'SUPERVISOR_APPROVE') {
      // No admin is assigned yet — let every admin know one is waiting.
      const admins = await db.user.findMany({ where: { role: 'ADMIN' } })
      await Promise.all(
        admins.map((a) => notify({ ...base, recipientId: a.id, message: `approved "${existing.title}" — it now needs admin review` }))
      )
    } else {
      // SUPERVISOR_REJECT / ADMIN_APPROVE / ADMIN_REJECT → back to the student.
      await notify({ ...base, recipientId: existing.studentId, message: `moved your proposal "${existing.title}" to ${stageLabel}` })
    }
  } catch (err) {
    console.error('[proposals] notify failed:', err)
  }

  return NextResponse.json({ item })
}
