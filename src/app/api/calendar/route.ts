import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'

/** Parse a value into a valid Date, or null if it isn't one. */
function parseDate(v: unknown): Date | null {
  if (typeof v !== 'string' && !(v instanceof Date)) return null
  const d = new Date(v as string)
  return isNaN(d.getTime()) ? null : d
}

export async function GET(req: NextRequest) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const facultyId = searchParams.get('facultyId')

  // Build visibility filter: the caller's own personal events (never another
  // user's, regardless of what a ?userId= param claims) + global + faculty events
  const visibilityFilters: unknown[] = [
    { visibility: 'GLOBAL' },
    { visibility: 'PERSONAL', ownerId: identity.userId },
  ]
  if (facultyId) {
    visibilityFilters.push({ visibility: 'FACULTY', facultyId })
  }

  const where: Record<string, unknown> = {
    OR: visibilityFilters,
  }
  const fromD = parseDate(from)
  const toD = parseDate(to)
  if (fromD && toD) {
    where.start = { gte: fromD, lte: toD }
  }

  const items = await db.calendarEvent.findMany({ where, orderBy: { start: 'asc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { title, description, type, start, end, location, color, visibility, facultyId, recurrence, reminder } = body

  const startD = parseDate(start)
  const endD = parseDate(end)
  if (!title?.trim() || !startD || !endD) {
    return NextResponse.json({ error: 'title, start, and end (valid dates) are required' }, { status: 400 })
  }

  // Only an admin may publish a GLOBAL (everyone-sees-it) event. Anyone else's
  // event is forced to PERSONAL and owned by them, so it can't be edited or
  // deleted by other users.
  const isAdmin = identity.role === 'ADMIN'
  const resolvedVisibility = isAdmin ? (visibility || 'PERSONAL') : 'PERSONAL'

  const event = await db.calendarEvent.create({
    data: {
      title: title.trim(),
      description: description || null,
      type: type || 'PERSONAL',
      start: startD,
      end: endD,
      location: location || null,
      color: color || 'emerald',
      ownerId: identity.userId,
      visibility: resolvedVisibility,
      facultyId: resolvedVisibility === 'FACULTY' ? (facultyId || null) : null,
      createdBy: identity.userId,
      recurrence: recurrence || null,
      reminder: reminder || null,
    },
  })

  return NextResponse.json({ item: event })
}

/** Load an event and confirm the caller may mutate it (owner, or admin for global/other). */
async function authorizeMutation(id: string, identity: { userId: string; role: string }) {
  const event = await db.calendarEvent.findUnique({ where: { id } })
  if (!event) return { error: 'not found', status: 404 as const }
  const isOwner = event.ownerId === identity.userId
  if (!isOwner && identity.role !== 'ADMIN') {
    return { error: 'You can only change your own calendar events', status: 403 as const }
  }
  if (event.visibility === 'GLOBAL' && identity.role !== 'ADMIN') {
    return { error: 'Only an administrator can change a global event', status: 403 as const }
  }
  return { event }
}

export async function PUT(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { id, ...updates } = body
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  const guard = await authorizeMutation(id, identity)
  if ('error' in guard) return NextResponse.json({ error: guard.error }, { status: guard.status })

  const data: Record<string, unknown> = {}
  if (updates.title !== undefined) data.title = updates.title
  if (updates.description !== undefined) data.description = updates.description
  if (updates.type !== undefined) data.type = updates.type
  if (updates.start !== undefined) {
    const d = parseDate(updates.start)
    if (!d) return NextResponse.json({ error: 'start must be a valid date' }, { status: 400 })
    data.start = d
  }
  if (updates.end !== undefined) {
    const d = parseDate(updates.end)
    if (!d) return NextResponse.json({ error: 'end must be a valid date' }, { status: 400 })
    data.end = d
  }
  if (updates.location !== undefined) data.location = updates.location
  if (updates.color !== undefined) data.color = updates.color
  if (updates.isCompleted !== undefined) data.isCompleted = updates.isCompleted
  if (updates.recurrence !== undefined) data.recurrence = updates.recurrence
  if (updates.reminder !== undefined) data.reminder = updates.reminder

  const event = await db.calendarEvent.update({ where: { id }, data })
  return NextResponse.json({ item: event })
}

export async function DELETE(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  const guard = await authorizeMutation(id, identity)
  if ('error' in guard) return NextResponse.json({ error: guard.error }, { status: guard.status })

  await db.calendarEvent.deleteMany({ where: { id } })
  return NextResponse.json({ ok: true })
}
