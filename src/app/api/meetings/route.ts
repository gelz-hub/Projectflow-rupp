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

  const items = await db.meeting.findMany({ orderBy: { date: 'asc' } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { title, description, date, duration, location, participants, agenda, coverImage } = body as {
    title?: string
    description?: string
    date?: string
    duration?: number
    location?: string
    participants?: string
    agenda?: string
    coverImage?: string
  }
  const when = parseDate(date)
  if (!title?.trim() || !when || !location?.trim()) {
    return NextResponse.json({ error: 'title, a valid date, and location are required' }, { status: 400 })
  }
  const item = await db.meeting.create({
    data: {
      title: title.trim(),
      description: description || null,
      date: when,
      duration: typeof duration === 'number' && duration > 0 ? duration : 60,
      location: location.trim(),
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
