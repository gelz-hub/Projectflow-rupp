import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { campusDayLabel, campusTimeLabel } from '@/lib/dates'
import { isInMeeting, type MeetingPerson } from '@/lib/meeting-people'
import { REQUEST_STATUSES } from '@/lib/meeting-requests'
import { notify } from '@/lib/notify'

const MAX_PEOPLE = 50

/** Parse a value into a valid Date, or null if it isn't one. */
function parseDate(v: unknown): Date | null {
  if (typeof v !== 'string' && !(v instanceof Date)) return null
  const d = new Date(v as string)
  return isNaN(d.getTime()) ? null : d
}

export async function GET(req: NextRequest) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  // Everybody, the admin too, gets only the meetings they are in: this list also
  // fills the dashboard and the calendar. The text filter narrows the rows, and
  // isInMeeting makes the decision.
  const rows = await db.meeting.findMany({ where: { participants: { contains: identity.userId }, status: { notIn: REQUEST_STATUSES } }, orderBy: { date: 'asc' } })
  return NextResponse.json({ items: rows.filter((m) => isInMeeting(identity, m.participants)) })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { title, description, date, duration, location, participantIds, agenda, coverImage } = body as {
    title?: string
    description?: string
    date?: string
    duration?: number
    location?: string
    participantIds?: unknown
    agenda?: string
    coverImage?: string
  }
  const when = parseDate(date)
  if (!title?.trim() || !when || !location?.trim()) {
    return NextResponse.json({ error: 'title, a valid date, and location are required' }, { status: 400 })
  }

  const others = Array.isArray(participantIds)
    ? [...new Set(participantIds.filter((id): id is string => typeof id === 'string' && id !== identity.userId))]
    : []
  if (others.length === 0) return NextResponse.json({ error: 'Choose who joins the meeting' }, { status: 400 })
  if (others.length > MAX_PEOPLE) return NextResponse.json({ error: `Choose at most ${MAX_PEOPLE} people` }, { status: 400 })

  // Names and pictures come from the database, never from the request.
  const people = await db.user.findMany({
    where: { id: { in: [identity.userId, ...others] }, role: { in: ['STUDENT', 'SUPERVISOR', 'ADMIN'] }, removedAt: null },
    select: { id: true, name: true, avatar: true, role: true },
  })
  // A supervisor's time is theirs to give: see /api/meetings/requests.
  if (identity.role === 'STUDENT' && people.some((p) => p.role !== 'STUDENT')) {
    return NextResponse.json({ error: 'Ask your supervisor for a meeting instead' }, { status: 403 })
  }
  const planner = people.find((p) => p.id === identity.userId)
  if (!planner || people.length !== others.length + 1) {
    return NextResponse.json({ error: 'Somebody you chose has no account' }, { status: 400 })
  }
  const invited = people.filter((p) => p !== planner)
  const participants: MeetingPerson[] = [planner, ...invited].map(({ id, name, avatar }) => ({ id, name, avatar, rsvp: id === planner.id ? 'YES' : 'INVITED' }))

  const item = await db.meeting.create({
    data: {
      title: title.trim(),
      description: description || null,
      date: when,
      duration: typeof duration === 'number' && duration > 0 ? duration : 60,
      location: location.trim(),
      participants: JSON.stringify(participants),
      agenda: agenda || null,
      coverImage: coverImage || null,
      notes: null,
      attachments: null,
      actionItems: null,
      status: 'SCHEDULED',
    },
  })

  // The meeting is saved, so a notification that fails must not undo it.
  await Promise.allSettled(
    invited.map((p) =>
      notify({
        recipientId: p.id,
        actorId: planner.id,
        actorName: planner.name,
        actorAvatar: planner.avatar,
        message: `invited you to the meeting "${item.title}" on ${campusDayLabel(when)} at ${campusTimeLabel(when)}.`,
        type: 'ASSIGNMENT',
        link: '/meetings',
      })
    )
  )
  return NextResponse.json({ item })
}
