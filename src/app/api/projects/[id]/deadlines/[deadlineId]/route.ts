import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { campusDay, campusDayLabel } from '@/lib/dates'
import { notifyMembers } from '@/lib/notify'
import { projectAccess } from '@/lib/project-access'
import { checkDeadlineDay, checkDeadlineTitle } from '@/lib/project-deadlines'

/* PATCH and DELETE /api/projects/[id]/deadlines/[deadlineId] — for the project's supervisor. */

type Params = { params: Promise<{ id: string; deadlineId: string }> }
const REFUSAL = "Only this project's supervisor can change its deadlines"

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id, deadlineId } = await params
  const access = await projectAccess(req, id, ['supervisor'], REFUSAL)
  if (access instanceof NextResponse) return access
  const { project, identity } = access
  const existing = await db.projectDeadline.findFirst({ where: { id: deadlineId, projectId: id } })
  if (!existing) return NextResponse.json({ error: 'This deadline was removed' }, { status: 404 })

  const body = ((await req.json().catch(() => null)) ?? {}) as { title?: unknown; due?: unknown; done?: unknown }
  const data: Prisma.ProjectDeadlineUpdateInput = {}
  let title = existing.title
  if (body.title !== undefined) {
    const checked = checkDeadlineTitle(body.title)
    if (typeof checked !== 'string') return NextResponse.json(checked, { status: 400 })
    data.title = title = checked
  }
  // A late deadline keeps its date when only its name changes.
  let moved: Date | null = null
  if (body.due !== undefined && body.due !== existing.dueAt.toISOString().slice(0, 10)) {
    const checked = checkDeadlineDay(body.due)
    if ('error' in checked) return NextResponse.json(checked, { status: 400 })
    data.dueAt = checked
    if (campusDay(checked) !== campusDay(existing.dueAt)) moved = checked
  }
  if (typeof body.done === 'boolean') data.doneAt = body.done ? existing.doneAt ?? new Date() : null

  // updateMany, so a deadline removed a moment ago is not an error.
  const { count } = await db.projectDeadline.updateMany({ where: { id: deadlineId, projectId: id }, data: data as Prisma.ProjectDeadlineUpdateManyMutationInput })
  if (count === 0) return NextResponse.json({ error: 'This deadline was removed' }, { status: 404 })
  if (moved && project.status !== 'COMPLETED') {
    await notifyMembers(project.id, identity.userId, `moved a deadline in "${project.title}". "${title}" is now due on ${campusDayLabel(moved)}.`)
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const { id, deadlineId } = await params
  const access = await projectAccess(req, id, ['supervisor'], REFUSAL)
  if (access instanceof NextResponse) return access
  await db.projectDeadline.deleteMany({ where: { id: deadlineId, projectId: id } })
  return NextResponse.json({ ok: true })
}
