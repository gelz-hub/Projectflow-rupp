import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const userId = searchParams.get('userId')
  const facultyId = searchParams.get('facultyId')

  // Build visibility filter: personal events + global events + faculty events
  const visibilityFilters: unknown[] = [{ visibility: 'GLOBAL' }]
  if (userId) {
    visibilityFilters.push({ visibility: 'PERSONAL', ownerId: userId })
  }
  if (facultyId) {
    visibilityFilters.push({ visibility: 'FACULTY', facultyId })
  }

  const where: Record<string, unknown> = {
    OR: visibilityFilters,
  }
  if (from && to) {
    where.start = { gte: new Date(from), lte: new Date(to) }
  }

  const items = await db.calendarEvent.findMany({ where, orderBy: { start: 'asc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { title, description, type, start, end, location, color, ownerId, visibility, facultyId, recurrence, reminder } = body

  if (!title || !start || !end) {
    return NextResponse.json({ error: 'title, start, and end are required' }, { status: 400 })
  }

  const event = await db.calendarEvent.create({
    data: {
      title,
      description: description || null,
      type: type || 'PERSONAL',
      start: new Date(start),
      end: new Date(end),
      location: location || null,
      color: color || 'emerald',
      ownerId: ownerId || null,
      visibility: visibility || 'PERSONAL',
      facultyId: facultyId || null,
      createdBy: body.createdBy || null,
      recurrence: recurrence || null,
      reminder: reminder || null,
    },
  })

  return NextResponse.json({ item: event })
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  const { id, ...updates } = body
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  const data: Record<string, unknown> = {}
  if (updates.title !== undefined) data.title = updates.title
  if (updates.description !== undefined) data.description = updates.description
  if (updates.type !== undefined) data.type = updates.type
  if (updates.start !== undefined) data.start = new Date(updates.start)
  if (updates.end !== undefined) data.end = new Date(updates.end)
  if (updates.location !== undefined) data.location = updates.location
  if (updates.color !== undefined) data.color = updates.color
  if (updates.isCompleted !== undefined) data.isCompleted = updates.isCompleted
  if (updates.recurrence !== undefined) data.recurrence = updates.recurrence
  if (updates.reminder !== undefined) data.reminder = updates.reminder

  const event = await db.calendarEvent.update({ where: { id }, data })
  return NextResponse.json({ item: event })
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 })
  }

  await db.calendarEvent.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
