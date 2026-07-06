import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const item = await db.meeting.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json({ item })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const { notes, actionItems, status } = body as {
    notes?: string
    actionItems?: string
    status?: string
  }

  const existing = await db.meeting.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const data: Record<string, unknown> = {}
  if (typeof notes === 'string') data.notes = notes
  if (typeof actionItems === 'string') data.actionItems = actionItems
  if (typeof status === 'string') data.status = status

  const item = await db.meeting.update({ where: { id }, data })
  return NextResponse.json({ item })
}
