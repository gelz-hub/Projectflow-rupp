import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { CHOSEN_STATUSES, withStatus } from '@/lib/project-status'
import { getMembers } from '@/lib/project-team'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const item = await db.project.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json({ item: withStatus(item), members: await getMembers(id) })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Editing the shared project registry (status, deadline, supervisor…) is a
  // staff action. The team and the report dates have their own routes, for the
  // supervisor only. Students work through My Projects, proposals and progress
  // reports, which are scoped to them individually.
  const identity = requireRole(req, ['SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const {
    status,
    progress,
    title,
    description,
    coverImage,
    deadline,
    supervisorId,
    departmentId,
    tags,
    featured,
    archived,
  } = body as {
    status?: string
    progress?: number
    title?: string
    description?: string
    coverImage?: string
    deadline?: string
    supervisorId?: string
    departmentId?: string | null
    tags?: string[]
    featured?: boolean
    archived?: boolean
  }

  const existing = await db.project.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'not found' }, { status: 404 })
  // Otherwise any supervisor could make themselves this project's supervisor
  // and then score it.
  if (identity.role === 'SUPERVISOR' && existing.supervisorId !== identity.userId) {
    return NextResponse.json({ error: 'You can only edit projects you supervise' }, { status: 403 })
  }

  if (title !== undefined && !title.trim()) {
    return NextResponse.json({ error: 'title cannot be empty' }, { status: 400 })
  }
  if (title !== undefined && title.trim() !== existing.title) {
    const duplicate = await db.project.findFirst({
      where: { title: { equals: title.trim() }, archived: false, NOT: { id } },
    })
    if (duplicate) {
      return NextResponse.json({ error: 'A project with this exact title already exists' }, { status: 409 })
    }
  }
  if (description !== undefined && !description.trim()) {
    return NextResponse.json({ error: 'description cannot be empty' }, { status: 400 })
  }
  if (status !== undefined && !CHOSEN_STATUSES.includes(status)) {
    return NextResponse.json({ error: status === 'OVERDUE' ? 'A project becomes overdue by itself when its deadline passes' : 'invalid status' }, { status: 400 })
  }
  if (progress !== undefined && (isNaN(progress) || progress < 0 || progress > 100)) {
    return NextResponse.json({ error: 'progress must be between 0 and 100' }, { status: 400 })
  }

  const data: Record<string, unknown> = {}
  if (typeof status === 'string') data.status = status
  if (typeof progress === 'number') data.progress = progress
  if (typeof title === 'string') data.title = title.trim()
  if (typeof description === 'string') data.description = description.trim()
  if (typeof coverImage === 'string') data.coverImage = coverImage.trim()

  if (deadline !== undefined) {
    const deadlineDate = new Date(deadline)
    if (isNaN(deadlineDate.getTime())) {
      return NextResponse.json({ error: 'deadline must be a valid date' }, { status: 400 })
    }
    data.deadline = deadlineDate
  }

  // The form always sends the supervisor. A finished project may keep one who was removed.
  if (supervisorId !== undefined && supervisorId !== existing.supervisorId) {
    const supervisor = await db.user.findUnique({ where: { id: supervisorId } })
    if (!supervisor || supervisor.removedAt) return NextResponse.json({ error: 'supervisor not found' }, { status: 400 })
    data.supervisorId = supervisor.id
    data.supervisorName = supervisor.name
    data.supervisorAvatar = supervisor.avatar || null
  }

  if (departmentId !== undefined) {
    if (departmentId) {
      const dept = await db.department.findUnique({ where: { id: departmentId } })
      if (!dept) return NextResponse.json({ error: 'department not found' }, { status: 400 })
    }
    data.departmentId = departmentId || null
  }

  if (tags !== undefined) {
    data.tags = tags.length ? JSON.stringify(tags) : null
  }
  if (typeof featured === 'boolean') data.featured = featured
  if (typeof archived === 'boolean') data.archived = archived

  const item = await db.project.update({ where: { id }, data })
  return NextResponse.json({ item: withStatus(item) })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const { count } = await db.project.deleteMany({ where: { id } })
  return NextResponse.json(count ? { ok: true } : { error: 'not found' }, { status: count ? 200 : 404 })
}
