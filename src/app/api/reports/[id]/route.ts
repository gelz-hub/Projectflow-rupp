import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { logActivity, notify } from '@/lib/notify'
import { MAX_REPORT_TEXT, REPORT_TYPES } from '@/lib/reports'

/* PATCH /api/reports/[id] — the supervisor gives feedback, or marks the report as read. */

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['SUPERVISOR'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const body = ((await req.json().catch(() => null)) ?? {}) as { feedback?: unknown }
  const feedback = typeof body.feedback === 'string' && body.feedback.trim() ? body.feedback.trim() : null
  if (feedback && feedback.length > MAX_REPORT_TEXT) {
    return NextResponse.json({ error: `Keep the feedback under ${MAX_REPORT_TEXT} characters` }, { status: 400 })
  }

  const report = await db.submission.findUnique({ where: { id } })
  if (!report || report.status === 'DRAFT' || !REPORT_TYPES.includes(report.type)) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 })
  }
  const project = report.projectId ? await db.project.findUnique({ where: { id: report.projectId }, select: { supervisorId: true } }) : null
  if (project?.supervisorId !== identity.userId) {
    return NextResponse.json({ error: "Only this project's supervisor can answer the report" }, { status: 403 })
  }

  const firstAnswer = report.status === 'PENDING'
  // Marking as read never removes feedback that was already given.
  if (!firstAnswer && (!feedback || feedback === report.feedback)) return NextResponse.json({ ok: true })
  await db.submission.update({
    where: { id },
    data: { status: 'APPROVED', reviewedAt: new Date(), ...(feedback && { feedback }) },
  })

  try {
    const reviewer = await db.user.findUnique({ where: { id: identity.userId } })
    const actor = { actorId: identity.userId, actorName: reviewer?.name ?? 'Your supervisor', actorAvatar: reviewer?.avatar }
    await notify({
      ...actor,
      recipientId: report.studentId,
      message: `${feedback ? 'gave feedback on' : 'read'} your progress report for "${report.projectName}"`,
      type: feedback ? 'COMMENT' : 'APPROVAL',
      priority: feedback ? 'IMPORTANT' : 'NORMAL',
      link: '/reports',
    })
    if (feedback) await logActivity({ ...actor, verb: 'COMMENTED', objectName: report.title, context: report.projectName })
  } catch (err) {
    console.error('[reports] notify failed:', err)
  }
  return NextResponse.json({ ok: true })
}
