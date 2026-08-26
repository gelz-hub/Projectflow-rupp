import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

/* ------------------------------------------------------------------ */
/* Submissions API — used by the Review Queue (Supervisor)             */
/* ------------------------------------------------------------------ */
/* GET  /api/submissions?supervisorId=X&status=PENDING                 */
/* POST /api/submissions  — create a new submission (student submits)  */
/* PATCH /api/submissions  — approve / request changes / delete        */
/* ------------------------------------------------------------------ */

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const supervisorId = searchParams.get('supervisorId')
  const status = searchParams.get('status')
  const studentId = searchParams.get('studentId')

  const where: Record<string, unknown> = {}
  if (supervisorId) where.supervisorId = supervisorId
  if (status) where.status = status
  if (studentId) where.studentId = studentId

  const items = await db.submission.findMany({ where, orderBy: { submittedAt: 'desc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { type, title, studentId, studentName, studentAvatar, supervisorId, projectId, projectName, priority } = body
  if (!type || !title || !studentId || !studentName) {
    return NextResponse.json({ error: 'type, title, studentId, studentName are required' }, { status: 400 })
  }
  const item = await db.submission.create({
    data: {
      type, title, studentId, studentName, studentAvatar,
      supervisorId: supervisorId || null,
      projectId: projectId || null,
      projectName: projectName || null,
      priority: priority || 'NORMAL',
      status: 'PENDING',
    },
  })
  return NextResponse.json({ item })
}

export async function PATCH(req: NextRequest) {
  const identity = requireRole(req, ['SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json()
  const { id, action, feedback } = body as { id: string; action: 'APPROVE' | 'REJECT' | 'DELETE'; feedback?: string }

  if (!id || !action) {
    return NextResponse.json({ error: 'id and action are required' }, { status: 400 })
  }

  if (action === 'DELETE') {
    await db.submission.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  }

  if (action === 'APPROVE') {
    const item = await db.submission.update({
      where: { id },
      data: { status: 'APPROVED', reviewedAt: new Date(), feedback: feedback || null },
    })
    return NextResponse.json({ item })
  }

  if (action === 'REJECT') {
    const item = await db.submission.update({
      where: { id },
      data: { status: 'CHANGES_REQUESTED', reviewedAt: new Date(), feedback: feedback || 'Please review and resubmit with the requested changes.' },
    })
    return NextResponse.json({ item })
  }

  return NextResponse.json({ error: 'invalid action' }, { status: 400 })
}
