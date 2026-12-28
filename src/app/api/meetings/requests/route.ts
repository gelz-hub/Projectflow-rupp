import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { campusDayLabel, campusTimeLabel } from '@/lib/dates'
import { isInMeeting } from '@/lib/meeting-people'
import { proposedBy, readMeetingTime, requestFor, supervisorsOf } from '@/lib/meeting-requests'
import { notify } from '@/lib/notify'

/* GET  /api/meetings/requests: your open requests, and for a student who they can ask. */
/* POST /api/meetings/requests: a student asks their supervisor for a meeting.          */

export async function GET(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR'])
  if (!isServerIdentity(identity)) return identity
  const student = identity.role === 'STUDENT'

  const [rows, supervisors] = await Promise.all([
    db.meeting.findMany({
      where: {
        participants: { contains: identity.userId },
        // The student keeps seeing a "no" until the day they asked for has passed.
        OR: [{ status: 'REQUESTED' }, ...(student ? [{ status: 'DECLINED', date: { gte: new Date() } }] : [])],
      },
      orderBy: { date: 'asc' },
    }),
    student ? supervisorsOf(identity.userId) : [],
  ])
  const items = rows.filter((m) => isInMeeting(identity, m.participants)).map((m) => requestFor(identity.userId, m))
  return NextResponse.json({ items, supervisors })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT'])
  if (!isServerIdentity(identity)) return identity

  const body = (await req.json().catch(() => null)) ?? {}
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  if (!title || title.length > 200) {
    return NextResponse.json({ error: 'Write what you want to talk about, in at most 200 letters' }, { status: 400 })
  }
  const time = readMeetingTime(body)
  if ('error' in time) return NextResponse.json({ error: time.error }, { status: 400 })

  const supervisor = (await supervisorsOf(identity.userId)).find((s) => s.id === body.supervisorId)
  if (!supervisor) return NextResponse.json({ error: 'You can only ask your own supervisor' }, { status: 403 })
  const student = await db.user.findUnique({ where: { id: identity.userId }, select: { id: true, name: true, avatar: true } })
  if (!student) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const open = await db.meeting.findMany({
    where: { status: 'REQUESTED', AND: [{ participants: { contains: student.id } }, { participants: { contains: supervisor.id } }] },
    select: { id: true },
    take: 1,
  })
  if (open.length > 0) {
    return NextResponse.json({ error: `You already asked ${supervisor.name}. Change that request instead.` }, { status: 409 })
  }

  const people = [student, supervisor].map((p) => ({ ...p, rsvp: '' }))
  const item = await db.meeting.create({
    data: { title, ...time, participants: proposedBy(people, student.id), status: 'REQUESTED' },
  })
  await notify({
    recipientId: supervisor.id,
    actorId: student.id,
    actorName: student.name,
    actorAvatar: student.avatar,
    message: `asks for a meeting on ${campusDayLabel(time.date)} at ${campusTimeLabel(time.date)}: "${title}".`,
    type: 'ASSIGNMENT',
    priority: 'IMPORTANT',
    link: '/meetings',
  }).catch((err) => console.error('[meeting requests] notify failed:', err))
  return NextResponse.json({ item: requestFor(student.id, item) }, { status: 201 })
}
