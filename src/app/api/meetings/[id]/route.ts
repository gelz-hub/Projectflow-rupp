import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { canOpenMeeting } from '@/lib/meeting-people'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const item = await db.meeting.findUnique({ where: { id } })
  if (!item || !canOpenMeeting(identity, item.participants)) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json({ item })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const { notes, actionItems, status } = body as {
    notes?: string
    actionItems?: string
    status?: string
  }

  const data: Record<string, unknown> = {}
  if (typeof notes === 'string') data.notes = notes
  if (typeof actionItems === 'string') data.actionItems = actionItems
  if (typeof status === 'string') data.status = status

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'nothing to update' }, { status: 400 })
  }

  const existing = await db.meeting.findUnique({ where: { id } })
  if (!existing || !canOpenMeeting(identity, existing.participants)) {
    return NextResponse.json({ error: 'not found' }, { status: 404 })
  }

  const item = await db.meeting.update({ where: { id }, data })
  return NextResponse.json({ item })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const existing = await db.meeting.findUnique({ where: { id } })
  if (!existing || !canOpenMeeting(identity, existing.participants)) {
    return NextResponse.json({ error: 'not found' }, { status: 404 })
  }
  await db.meeting.deleteMany({ where: { id } })
  return NextResponse.json({ ok: true })
}
