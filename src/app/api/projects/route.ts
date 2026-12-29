import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { defaultCover } from '@/lib/project-cover'
import { CHOSEN_STATUSES, statusWhere, withStatus } from '@/lib/project-status'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const featured = searchParams.get('featured')
  const q = searchParams.get('q')?.trim()
  const archived = searchParams.get('archived') // 'true' | 'false' | null (null = exclude archived, matches prior default behavior)
  const limit = Math.min(Number(searchParams.get('limit') || '50'), 100)
  const page = Math.max(Number(searchParams.get('page') || '1'), 1)

  const where: Record<string, unknown> = {}
  // Kept apart from the text search below, which may use the same fields.
  if (status) where.AND = [statusWhere(status)]
  if (featured === 'true') where.featured = true
  // ?mine=true — the projects the signed-in person works on or supervises.
  const mine = searchParams.get('mine') === 'true'
  if (mine) {
    const identity = getServerIdentity(req)
    if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (identity.role === 'STUDENT') where.members = { some: { studentId: identity.userId } }
    else where.supervisorId = identity.userId
  }
  // ?myStudents=true: every project of the students assigned to this supervisor,
  // whoever supervises it, with the members' ids to match them by.
  const myStudents = searchParams.get('myStudents') === 'true'
  if (myStudents) {
    const identity = requireRole(req, ['SUPERVISOR'])
    if (!isServerIdentity(identity)) return identity
    where.members = { some: { student: { supervisorId: identity.userId } } }
  }
  where.archived = archived === 'true' ? true : false
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ]
  }

  const [items, total] = await Promise.all([
    db.project.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: (page - 1) * limit,
      // The people on a project also get its open deadlines, for the dashboard and the calendar.
      include: {
        deadlines: mine && { select: { id: true, title: true, dueAt: true, doneAt: true }, orderBy: { dueAt: 'asc' } },
        members: myStudents && { select: { studentId: true } },
      },
    }),
    db.project.count({ where }),
  ])
  return NextResponse.json({ items: items.map((p) => withStatus(p)), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) })
}

export async function POST(req: NextRequest) {
  // A student's project starts from an approved proposal, never from here.
  // The team is chosen by the supervisor with PUT /api/projects/[id]/team.
  const identity = requireRole(req, ['SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const {
    title,
    description,
    coverImage,
    deadline,
    supervisorId,
    departmentId,
    tags,
    status,
    progress,
    featured,
  } = body as {
    title?: string
    description?: string
    coverImage?: string
    deadline?: string
    supervisorId?: string
    departmentId?: string | null
    tags?: string[]
    status?: string
    progress?: number
    featured?: boolean
  }

  if (!title?.trim() || !description?.trim() || !deadline || !supervisorId) {
    return NextResponse.json(
      { error: 'title, description, deadline, and supervisorId are required' },
      { status: 400 }
    )
  }

  const deadlineDate = new Date(deadline)
  if (isNaN(deadlineDate.getTime())) {
    return NextResponse.json({ error: 'deadline must be a valid date' }, { status: 400 })
  }

  const supervisor = await db.user.findUnique({ where: { id: supervisorId } })
  if (!supervisor || supervisor.removedAt) {
    return NextResponse.json({ error: 'supervisor not found' }, { status: 400 })
  }

  if (departmentId) {
    const dept = await db.department.findUnique({ where: { id: departmentId } })
    if (!dept) return NextResponse.json({ error: 'department not found' }, { status: 400 })
  }

  const duplicate = await db.project.findFirst({
    where: { title: { equals: title.trim() }, archived: false },
  })
  if (duplicate) {
    return NextResponse.json({ error: 'A project with this exact title already exists' }, { status: 409 })
  }

  const resolvedStatus = status && CHOSEN_STATUSES.includes(status) ? status : 'IN_PROGRESS'

  const item = await db.project.create({
    data: {
      title: title.trim(),
      description: description.trim(),
      coverImage: coverImage?.trim() || defaultCover(title.trim()),
      status: resolvedStatus,
      progress: typeof progress === 'number' ? Math.min(100, Math.max(0, progress)) : 0,
      deadline: deadlineDate,
      supervisorId: supervisor.id,
      supervisorName: supervisor.name,
      supervisorAvatar: supervisor.avatar || null,
      departmentId: departmentId || null,
      tags: tags && tags.length ? JSON.stringify(tags) : null,
      featured: !!featured,
    },
  })
  return NextResponse.json({ item: withStatus(item) }, { status: 201 })
}
