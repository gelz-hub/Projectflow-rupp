import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { campusDayLabel } from '@/lib/dates'
import { notifyMembers } from '@/lib/notify'
import { projectAccess } from '@/lib/project-access'
import { MAX_DEADLINES, checkDeadlineDay, checkDeadlineTitle } from '@/lib/project-deadlines'

/* ------------------------------------------------------------------ */
/* GET  /api/projects/[id]/deadlines — for the people on the project   */
/* POST /api/projects/[id]/deadlines — the supervisor adds one         */
/* ------------------------------------------------------------------ */

const select = { id: true, title: true, dueAt: true, doneAt: true }

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await projectAccess(req, id, ['supervisor', 'member', 'admin'], 'Only the people on this project can see its deadlines')
  if (access instanceof NextResponse) return access
  const items = await db.projectDeadline.findMany({ where: { projectId: id }, orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }], select })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await projectAccess(req, id, ['supervisor'], "Only this project's supervisor can add deadlines")
  if (access instanceof NextResponse) return access
  const { project, identity } = access
  if (project.status === 'COMPLETED') return NextResponse.json({ error: 'This project is finished' }, { status: 409 })

  const body = ((await req.json().catch(() => null)) ?? {}) as { title?: unknown; due?: unknown }
  const title = checkDeadlineTitle(body.title)
  if (typeof title !== 'string') return NextResponse.json(title, { status: 400 })
  const dueAt = checkDeadlineDay(body.due)
  if ('error' in dueAt) return NextResponse.json(dueAt, { status: 400 })
  if ((await db.projectDeadline.count({ where: { projectId: id } })) >= MAX_DEADLINES) {
    return NextResponse.json({ error: `A project can have ${MAX_DEADLINES} deadlines` }, { status: 409 })
  }

  const item = await db.projectDeadline.create({ data: { projectId: id, title, dueAt }, select })
  await notifyMembers(project.id, identity.userId, `added a deadline to "${project.title}". "${title}" is due on ${campusDayLabel(dueAt)}.`)
  return NextResponse.json({ item }, { status: 201 })
}
