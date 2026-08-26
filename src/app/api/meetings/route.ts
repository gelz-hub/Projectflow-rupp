import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const items = await db.meeting.findMany({ orderBy: { date: 'asc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { title, description, date, duration, location, participants, agenda, coverImage } = body as {
    title: string
    description?: string
    date: string
    duration?: number
    location: string
    participants?: string
    agenda?: string
    coverImage?: string
  }
  if (!title || !date || !location) {
    return NextResponse.json({ error: 'title, date, and location are required' }, { status: 400 })
  }
  const item = await db.meeting.create({
    data: {
      title,
      description: description || null,
      date: new Date(date),
      duration: duration || 60,
      location,
      participants: participants || null,
      agenda: agenda || null,
      coverImage: coverImage || null,
      notes: null,
      attachments: null,
      actionItems: null,
      status: 'SCHEDULED',
    },
  })
  return NextResponse.json({ item })
}
