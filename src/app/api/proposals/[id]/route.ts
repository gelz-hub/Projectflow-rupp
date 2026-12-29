import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { checkAttachment } from '@/lib/attachments'
import { notify } from '@/lib/notify'
import { checkTeammates, replaceTeam, resolveTeam, teamColumns, TX_OPTIONS, type ResolvedTeam } from '@/lib/project-team'
import { defaultCover } from '@/lib/project-cover'
import type { TeamSetup } from '@/lib/scoring'
import { PROPOSAL_TRANSITIONS, canEditProposal, normalizeStage, storedStagesFor, type ProposalAction } from '@/lib/proposal-workflow'

/* ------------------------------------------------------------------ */
/* GET    /api/proposals/[id]    — detail + full review timeline       */
/* PUT    /api/proposals/[id]    — edit before sending (student, own)  */
/* DELETE /api/proposals/[id]    — delete a DRAFT (student, own only)  */
/* PATCH  /api/proposals/[id]    — stage transitions (see actions)     */
/* ------------------------------------------------------------------ */

/**
 * The project this proposal already belongs to, if approving it should update
 * that project instead of creating one. The link comes from the student, so it
 * only counts when the project has the same supervisor and that student on it.
 */
async function findLinkedProject(proposal: { projectId: string | null; studentId: string; supervisorId: string | null }) {
  if (!proposal.projectId || !proposal.supervisorId) return null
  return db.project.findFirst({
    where: { id: proposal.projectId, supervisorId: proposal.supervisorId, members: { some: { studentId: proposal.studentId } } },
    select: {
      id: true, title: true, teamType: true, scoringMode: true, deadline: true,
      members: { select: { student: { select: { id: true, name: true, avatar: true } } }, orderBy: { createdAt: 'asc' } },
    },
  })
}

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
  const [project, teammates] = await Promise.all([
    findLinkedProject(item),
    db.user.findMany({
      where: { role: 'STUDENT', removedAt: null, suggestedFor: { some: { proposalId: id } } },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, avatar: true },
    }),
  ])
  return NextResponse.json({
    teammates,
    project: project && { ...project, members: project.members.map((m) => m.student) },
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
  if (!canEditProposal(existing.stage)) {
    return NextResponse.json({ error: 'You can only edit a draft, or a proposal your supervisor asked you to change' }, { status: 400 })
  }

  const body = await req.json().catch(() => ({}))
  const { title, abstract, supervisorId, departmentId, fileUrl, fileName, teammateIds } = body as {
    title?: string
    abstract?: string
    supervisorId?: string
    departmentId?: string
    fileUrl?: string
    fileName?: string
    /** Students the author would like to work with. Replaces the earlier list. */
    teammateIds?: string[]
  }

  // Asking for changes is part of one supervisor's review, so it stays with them.
  if (supervisorId !== undefined && existing.stage !== 'DRAFT') {
    return NextResponse.json({ error: 'You cannot change the supervisor after sending the proposal' }, { status: 400 })
  }

  const data: Record<string, unknown> = {}
  if (title !== undefined) data.title = title.trim()
  if (abstract !== undefined) data.abstract = abstract.trim()
  if (departmentId !== undefined) data.departmentId = departmentId || null
  if (fileUrl !== undefined) {
    const attachment = checkAttachment(typeof fileUrl === 'string' ? fileUrl : null, typeof fileName === 'string' ? fileName : null)
    if ('error' in attachment) return NextResponse.json({ error: attachment.error }, { status: 400 })
    Object.assign(data, attachment)
  }
  if (supervisorId !== undefined) {
    if (supervisorId) {
      const sup = await db.user.findUnique({ where: { id: supervisorId } })
      if (sup?.role !== 'SUPERVISOR' || sup.removedAt) return NextResponse.json({ error: 'supervisor not found' }, { status: 400 })
    }
    data.supervisorId = supervisorId || null
  }

  if (teammateIds !== undefined) {
    const ids = await checkTeammates(teammateIds, identity.userId)
    if ('error' in ids) return NextResponse.json({ error: ids.error }, { status: 400 })
    // Prisma does not touch updatedAt when only another table changes.
    data.updatedAt = new Date()
    data.teammates = { deleteMany: {}, create: ids.map((studentId) => ({ studentId })) }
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
  const { action, comment, team, deadline, changesDue } = body as {
    action?: ProposalAction
    comment?: string
    /** Approval only: solo or team, the students, and how a team is scored. */
    team?: Partial<TeamSetup>
    /** Approval only, when a new project is created: YYYY-MM-DD. */
    deadline?: string
    /** Asking for changes only: the day to send it again by, YYYY-MM-DD. */
    changesDue?: string
  }

  if (!action || !Object.hasOwn(PROPOSAL_TRANSITIONS, action)) {
    return NextResponse.json({ error: 'invalid action' }, { status: 400 })
  }
  const transition = PROPOSAL_TRANSITIONS[action]

  if (identity.role !== transition.role) {
    return NextResponse.json({ error: 'You do not have permission to perform this action' }, { status: 403 })
  }

  const existing = await db.proposal.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Proposal not found' }, { status: 404 })
  if (!transition.from.some((stage) => stage === normalizeStage(existing.stage))) {
    return NextResponse.json({ error: `Proposal must be in ${transition.from.join(' or ')} to perform ${action}` }, { status: 400 })
  }
  if (action === 'SUBMIT') {
    if (existing.studentId !== identity.userId) {
      return NextResponse.json({ error: 'You can only submit your own proposal' }, { status: 403 })
    }
    if (!existing.title.trim() || !existing.abstract.trim()) {
      return NextResponse.json({ error: 'Write a title and what you want to make before you send it' }, { status: 400 })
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

  let changesDueAt: Date | null = null
  if (action === 'SUPERVISOR_REQUEST_CHANGES') {
    if (typeof comment !== 'string' || !comment.trim()) {
      return NextResponse.json({ error: 'Write what the student should change' }, { status: 400 })
    }
    changesDueAt = new Date(changesDue ?? '')
    if (isNaN(changesDueAt.getTime()) || changesDueAt.getTime() <= Date.now()) {
      return NextResponse.json({ error: 'Choose a day in the future to send it again by' }, { status: 400 })
    }
  }

  // Approving turns the proposal into a project, so the supervisor has to say
  // who works on it and when it is due.
  let approval: { team: ResolvedTeam; projectId: string | null; deadline: Date | null; departmentId: string | null } | null = null
  if (action === 'SUPERVISOR_APPROVE') {
    if (Array.isArray(team?.memberIds) && !team.memberIds.includes(existing.studentId)) {
      return NextResponse.json({ error: 'The student who wrote the proposal must be on the project' }, { status: 400 })
    }
    const linked = await findLinkedProject(existing)
    const resolved = await resolveTeam(team, linked?.id)
    if ('error' in resolved) return NextResponse.json({ error: resolved.error }, { status: 400 })
    let due: Date | null = null
    if (!linked) {
      due = new Date(deadline ?? '')
      if (isNaN(due.getTime()) || due.getTime() <= Date.now()) {
        return NextResponse.json({ error: 'Choose a project deadline in the future' }, { status: 400 })
      }
    }
    const student = await db.user.findUnique({ where: { id: existing.studentId }, select: { departmentId: true } })
    approval = {
      team: resolved,
      projectId: linked?.id ?? null,
      deadline: due,
      departmentId: existing.departmentId ?? student?.departmentId ?? null,
    }
  }

  // The reviewer name is taken from the verified session, never the request body,
  // so the ProposalReview audit trail can't be spoofed.
  const reviewer = await db.user.findUnique({ where: { id: identity.userId } })
  const reviewerName = reviewer?.name || 'Unknown'

  const data: Record<string, unknown> = { stage: transition.to }
  if (action === 'SUBMIT') {
    data.submittedAt = new Date()
    data.changesDueAt = null
  }
  if (changesDueAt) data.changesDueAt = changesDueAt

  // The stage is checked again inside the update, so two decisions sent at the
  // same moment can't both be recorded.
  const item = await db.$transaction(async (tx) => {
    const { count } = await tx.proposal.updateMany({
      where: { id, stage: { in: transition.from.flatMap(storedStagesFor) } },
      data,
    })
    if (count === 0) return null
    if (approval?.projectId) {
      await replaceTeam(tx, approval.projectId, approval.team)
    } else if (approval) {
      const project = await tx.project.create({
        data: {
          title: existing.title,
          description: existing.abstract,
          coverImage: defaultCover(existing.title),
          deadline: approval.deadline!,
          supervisorId: identity.userId,
          supervisorName: reviewerName,
          supervisorAvatar: reviewer?.avatar ?? null,
          departmentId: approval.departmentId,
          ...teamColumns(approval.team),
          members: { create: approval.team.students.map((s) => ({ studentId: s.id })) },
        },
      })
      await tx.proposal.update({ where: { id }, data: { projectId: project.id } })
    }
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
  }, TX_OPTIONS)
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
      await notify({ ...base, recipientId: existing.supervisorId, message: existing.stage === 'CHANGES_REQUESTED' ? `changed the proposal "${existing.title}" and sent it again` : `submitted the proposal "${existing.title}" for your review` })
    } else if (action === 'SUPERVISOR_REQUEST_CHANGES') {
      await notify({ ...base, recipientId: existing.studentId, message: `asked for changes to your proposal "${existing.title}"` })
    } else {
      const decision = action === 'SUPERVISOR_APPROVE' ? 'approved' : 'rejected'
      await notify({ ...base, recipientId: existing.studentId, message: `${decision} your proposal "${existing.title}"` })
      const teammates = approval?.team.students.filter((s) => s.id !== existing.studentId) ?? []
      await Promise.all(
        teammates.map((s) =>
          notify({ ...base, type: 'ASSIGNMENT', link: '/my-projects', recipientId: s.id, message: `added you to the project "${existing.title}"` })
        )
      )
    }
  } catch (err) {
    console.error('[proposals] notify failed:', err)
  }

  return NextResponse.json({ item })
}
