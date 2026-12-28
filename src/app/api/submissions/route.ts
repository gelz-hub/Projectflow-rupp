import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { notify, logActivity } from '@/lib/notify'
import { REPORT_TYPES } from '@/lib/reports'

/* ------------------------------------------------------------------ */
/* Submissions API — used by the Review Queue (Supervisor)             */
/* ------------------------------------------------------------------ */
/* GET  /api/submissions?supervisorId=X&status=PENDING                 */
/* POST /api/submissions  — create a new submission (student submits)  */
/* PATCH /api/submissions  — approve / request changes / delete        */
/* ------------------------------------------------------------------ */

export async function GET(req: NextRequest) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  // Report drafts are only for the student, on the reports screen.
  const where: Record<string, unknown> = { NOT: { status: 'DRAFT' } }
  if (status) where.status = status

  // A student may only list their own submissions; a supervisor only those
  // routed to them. Admins may filter by any studentId/supervisorId.
  if (identity.role === 'STUDENT') {
    where.studentId = identity.userId
  } else if (identity.role === 'SUPERVISOR') {
    where.supervisorId = identity.userId
  } else {
    const supervisorId = searchParams.get('supervisorId')
    const studentId = searchParams.get('studentId')
    if (supervisorId) where.supervisorId = supervisorId
    if (studentId) where.studentId = studentId
  }

  const items = await db.submission.findMany({ where, orderBy: { submittedAt: 'desc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { type, title, projectId, projectName, priority } = body as {
    type?: string
    title?: string
    projectId?: string
    projectName?: string
    priority?: string
  }
  if (!type || !title?.trim()) {
    return NextResponse.json({ error: 'type and title are required' }, { status: 400 })
  }

  // Progress reports have text and a due date: POST /api/reports.
  if (REPORT_TYPES.includes(type)) {
    return NextResponse.json({ error: 'Send progress reports from the reports screen' }, { status: 400 })
  }

  // Identity (student + supervisor) is derived server-side, never trusted from
  // the body — a student can no longer file a report as someone else or route
  // it to an arbitrary supervisor.
  const student = await db.user.findUnique({ where: { id: identity.userId } })
  if (!student) return NextResponse.json({ error: 'student not found' }, { status: 404 })

  const item = await db.submission.create({
    data: {
      type,
      title: title.trim(),
      studentId: student.id,
      studentName: student.name,
      studentAvatar: student.avatar,
      supervisorId: student.supervisorId || null,
      projectId: projectId || null,
      projectName: projectName || null,
      priority: priority === 'URGENT' || priority === 'IMPORTANT' ? priority : 'NORMAL',
      status: 'PENDING',
    },
  })

  // Emit a real notification to the supervisor + an activity-feed row.
  try {
    if (item.supervisorId) {
      await notify({
        recipientId: item.supervisorId,
        actorId: student.id,
        actorName: student.name,
        actorAvatar: student.avatar,
        message: `submitted "${item.title}" for your review`,
        type: 'ASSIGNMENT',
        priority: item.priority === 'URGENT' ? 'URGENT' : 'NORMAL',
        link: '/review-queue',
      })
    }
    await logActivity({
      actorId: student.id,
      actorName: student.name,
      actorAvatar: student.avatar,
      verb: 'SUBMITTED',
      objectName: item.title,
      context: item.projectName || undefined,
    })
  } catch (err) {
    console.error('[submissions] notify failed:', err)
  }

  return NextResponse.json({ item })
}

export async function PATCH(req: NextRequest) {
  const identity = requireRole(req, ['SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { id, action, feedback } = body as { id?: string; action?: 'APPROVE' | 'REJECT' | 'DELETE'; feedback?: string }

  if (!id || !action) {
    return NextResponse.json({ error: 'id and action are required' }, { status: 400 })
  }

  const existing = await db.submission.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'submission not found' }, { status: 404 })

  // A supervisor may only act on submissions routed to them.
  if (identity.role === 'SUPERVISOR' && existing.supervisorId && existing.supervisorId !== identity.userId) {
    return NextResponse.json({ error: 'This submission is not in your review queue' }, { status: 403 })
  }

  // Feedback on a progress report goes through PATCH /api/reports/[id].
  if (REPORT_TYPES.includes(existing.type) && action !== 'DELETE') {
    return NextResponse.json({ error: 'Answer progress reports from the reports screen' }, { status: 400 })
  }

  // Only a supervisor can decide on a proposal, including one sent as a submission.
  if (existing.type === 'PROJECT_PROPOSAL' && action !== 'DELETE' && identity.role !== 'SUPERVISOR') {
    return NextResponse.json({ error: 'Only the supervisor can approve or reject a proposal' }, { status: 403 })
  }

  if (action === 'DELETE') {
    await db.submission.deleteMany({ where: { id } })
    return NextResponse.json({ ok: true })
  }

  const reviewer = await db.user.findUnique({ where: { id: identity.userId } })

  if (action === 'APPROVE' || action === 'REJECT') {
    const approved = action === 'APPROVE'
    const item = await db.submission.update({
      where: { id },
      data: {
        status: approved ? 'APPROVED' : 'CHANGES_REQUESTED',
        reviewedAt: new Date(),
        feedback: feedback?.trim() || (approved ? null : 'Please review and resubmit with the requested changes.'),
      },
    })

    try {
      await notify({
        recipientId: item.studentId,
        actorId: identity.userId,
        actorName: reviewer?.name || 'Your supervisor',
        actorAvatar: reviewer?.avatar,
        message: approved
          ? `approved your submission "${item.title}"`
          : `requested changes on "${item.title}"`,
        type: 'APPROVAL',
        priority: 'IMPORTANT',
        link: '/my-projects',
      })
      await logActivity({
        actorId: identity.userId,
        actorName: reviewer?.name || 'Supervisor',
        actorAvatar: reviewer?.avatar,
        verb: approved ? 'APPROVED' : 'REJECTED',
        objectName: item.title,
        context: item.projectName || undefined,
      })
    } catch (err) {
      console.error('[submissions] review notify failed:', err)
    }

    return NextResponse.json({ item })
  }

  return NextResponse.json({ error: 'invalid action' }, { status: 400 })
}
