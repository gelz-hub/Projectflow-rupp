import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { campusDay, campusDayLabel } from '@/lib/dates'
import { notify } from '@/lib/notify'
import { dueDates, isReportEvery } from '@/lib/reports'

/* PUT /api/projects/[id]/reports — how often the students report, and when the next one is due. */

const HOW_OFTEN = { WEEKLY: 'every week', MONTHLY: 'every month', SEMESTER: 'once a semester' }

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['SUPERVISOR'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const project = await db.project.findUnique({
    where: { id },
    select: { title: true, status: true, supervisorId: true, reportEvery: true, reportDueAt: true, members: { select: { studentId: true } } },
  })
  if (!project) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (project.supervisorId !== identity.userId) {
    return NextResponse.json({ error: "Only this project's supervisor can choose how often students report" }, { status: 403 })
  }

  const { every, due } = ((await req.json().catch(() => null)) ?? {}) as { every?: unknown; due?: unknown }
  if (every === null) {
    await db.project.update({ where: { id }, data: { reportEvery: null, reportDueAt: null } })
    return NextResponse.json({ ok: true })
  }
  if (!isReportEvery(every)) return NextResponse.json({ error: 'Choose how often the students report' }, { status: 400 })
  const day = typeof due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(due) ? new Date(`${due}T00:00:00Z`) : null
  // The second check catches days that do not exist, such as 31 February.
  if (!day || isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== due) {
    return NextResponse.json({ error: 'Choose the day the report is due' }, { status: 400 })
  }
  if (campusDay(day) < campusDay(new Date())) return NextResponse.json({ error: 'Choose today or a later day' }, { status: 400 })

  // Saving without a change must not forget a report that is late.
  if (every === project.reportEvery && project.reportDueAt) {
    const { next } = dueDates(project.reportDueAt, every)
    if (next && campusDay(next) === campusDay(day)) return NextResponse.json({ ok: true })
  }

  await db.project.update({ where: { id }, data: { reportEvery: every, reportDueAt: day } })
  if (project.status !== 'COMPLETED') {
    const supervisor = await db.user.findUnique({ where: { id: identity.userId } })
    const results = await Promise.allSettled(
      project.members.map((m) =>
        notify({
          recipientId: m.studentId,
          actorId: identity.userId,
          actorName: supervisor?.name ?? 'Your supervisor',
          actorAvatar: supervisor?.avatar,
          message: `asks for a progress report for "${project.title}" ${HOW_OFTEN[every]}. The next one is due on ${campusDayLabel(day)}.`,
          type: 'DEADLINE',
          priority: 'IMPORTANT',
          link: '/reports',
        })
      )
    )
    for (const r of results) if (r.status === 'rejected') console.error('[reports] notify failed:', r.reason)
  }
  return NextResponse.json({ ok: true })
}
