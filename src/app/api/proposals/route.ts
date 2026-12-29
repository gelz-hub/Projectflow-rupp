import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { nextStudentReminder, normalizeStage, storedStagesFor } from '@/lib/proposal-workflow'

/* ------------------------------------------------------------------ */
/* Proposals API — the supervisor's decision is final                  */
/* GET  /api/proposals?studentId=&supervisorId=&adminReviewerId=&stage= */
/* POST /api/proposals — create a new DRAFT proposal (student only)    */
/* ------------------------------------------------------------------ */

export async function GET(req: NextRequest) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const departmentId = searchParams.get('departmentId')
  const stage = searchParams.get('stage')

  const where: Record<string, unknown> = {}
  if (departmentId) where.departmentId = departmentId
  if (stage) where.stage = { in: storedStagesFor(stage) }

  // A student may only list their own proposals; a supervisor only those
  // routed to them. Admins may still filter by any of these ids.
  if (identity.role === 'STUDENT') {
    where.studentId = identity.userId
  } else if (identity.role === 'SUPERVISOR') {
    where.supervisorId = identity.userId
  } else {
    const studentId = searchParams.get('studentId')
    const supervisorId = searchParams.get('supervisorId')
    const adminReviewerId = searchParams.get('adminReviewerId')
    if (studentId) where.studentId = studentId
    if (supervisorId) where.supervisorId = supervisorId
    if (adminReviewerId) where.adminReviewerId = adminReviewerId
  }

  const rows = await db.proposal.findMany({ where, orderBy: { updatedAt: 'desc' } })
  const supervisorIds = [...new Set(rows.map((r) => r.supervisorId).filter((id): id is string => !!id))]
  const supervisors = await db.user.findMany({ where: { id: { in: supervisorIds } }, select: { id: true, name: true } })
  const nameById = new Map(supervisors.map((s) => [s.id, s.name]))
  // When the student may remind the supervisor about each waiting proposal.
  const reminders = identity.role === 'STUDENT'
    ? await db.proposalReview.findMany({ where: { proposalId: { in: rows.map((r) => r.id) }, action: 'STUDENT_REMIND' }, orderBy: { createdAt: 'asc' } })
    : []
  const lastReminder = new Map(reminders.map((r) => [r.proposalId, r.createdAt]))
  const items = rows.map((r) => ({
    ...r,
    stage: normalizeStage(r.stage),
    supervisorName: r.supervisorId ? nameById.get(r.supervisorId) ?? null : null,
    reminderAt: nextStudentReminder(r, lastReminder.get(r.id)),
  }))
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { title, abstract, projectId, departmentId, supervisorId, studentName, studentAvatar } = body as {
    title?: string
    abstract?: string
    projectId?: string
    departmentId?: string
    supervisorId?: string
    studentName?: string
    studentAvatar?: string
  }

  if (!title?.trim() || !abstract?.trim() || !studentName?.trim()) {
    return NextResponse.json({ error: 'title, abstract, and studentName are required' }, { status: 400 })
  }
  if (supervisorId) {
    const sup = await db.user.findUnique({ where: { id: supervisorId } })
    if (sup?.role !== 'SUPERVISOR' || sup.removedAt) return NextResponse.json({ error: 'supervisor not found' }, { status: 400 })
  }

  const item = await db.proposal.create({
    data: {
      studentId: identity.userId,
      studentName: studentName.trim(),
      studentAvatar: studentAvatar || null,
      title: title.trim(),
      abstract: abstract.trim(),
      projectId: projectId || null,
      departmentId: departmentId || null,
      supervisorId: supervisorId || null,
      stage: 'DRAFT',
    },
  })
  return NextResponse.json({ item }, { status: 201 })
}
