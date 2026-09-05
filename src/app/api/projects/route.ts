import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

const STATUS_VALUES = ['IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'OVERDUE']

const DEFAULT_COVERS = [
  '1522202176988-66273c2fd55f',
  '1517245386807-bb43f82c33c4',
  '1454165804606-c3d57bc86b40',
  '1518770660439-4636190af475',
  '1531497865144-0464ef8fb9a9',
  '1451187580459-43490279c0fa',
]

function defaultCover(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  const id = DEFAULT_COVERS[hash % DEFAULT_COVERS.length]
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=750&q=80`
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const featured = searchParams.get('featured')
  const q = searchParams.get('q')?.trim()
  const archived = searchParams.get('archived') // 'true' | 'false' | null (null = exclude archived, matches prior default behavior)
  const limit = Math.min(Number(searchParams.get('limit') || '50'), 100)
  const page = Math.max(Number(searchParams.get('page') || '1'), 1)

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (featured === 'true') where.featured = true
  where.archived = archived === 'true' ? true : false
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
    ]
  }

  const [items, total] = await Promise.all([
    db.project.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: (page - 1) * limit,
    }),
    db.project.count({ where }),
  ])
  return NextResponse.json({ items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const {
    title,
    description,
    coverImage,
    deadline,
    supervisorId,
    departmentId,
    teamMembers,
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
    teamMembers?: { name: string; avatar: string }[]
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
  if (!supervisor) {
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

  const resolvedStatus = status && STATUS_VALUES.includes(status) ? status : 'IN_PROGRESS'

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
      teamMembers: teamMembers && teamMembers.length ? JSON.stringify(teamMembers) : null,
      tags: tags && tags.length ? JSON.stringify(tags) : null,
      featured: !!featured,
    },
  })
  return NextResponse.json({ item }, { status: 201 })
}
