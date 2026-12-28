import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { campusDayLabel, campusTimeLabel } from '@/lib/dates'
import { meetingPeople } from '@/lib/meeting-people'
import { proposedBy, readMeetingTime } from '@/lib/meeting-requests'
import { notify } from '@/lib/notify'

/* PATCH  /api/meetings/requests/[id]: ACCEPT, PROPOSE another time, or DECLINE (supervisor). */
/* DELETE /api/meetings/requests/[id]: the student takes the request back.                    */

const NOT_FOUND = { error: 'This request is not open any more' }
const CHANGED = { error: 'This request was just changed. Look at it again.' }

const when = (d: Date) => `${campusDayLabel(d)} at ${campusTimeLabel(d)}`

async function findOpenRequest(id: string, userId: string) {
  const request = await db.meeting.findUnique({ where: { id } })
  if (!request || request.status !== 'REQUESTED') return null
  const people = meetingPeople(request.participants)
  const me = people.find((p) => p.id === userId)
  const other = people.find((p) => p.id !== userId)
  if (!me || !other) return null
  // The row must still be what we read, so two answers at once can't both count.
  const unchanged = { id, status: 'REQUESTED', participants: request.participants, date: request.date }
  const tell = (message: string) =>
    notify({
      recipientId: other.id ?? null,
      actorId: userId,
      actorName: me.name,
      actorAvatar: me.avatar,
      message,
      type: 'ASSIGNMENT',
      priority: 'IMPORTANT',
      link: '/meetings',
    }).catch((err) => console.error('[meeting requests] notify failed:', err))
  return { request, people, me, unchanged, tell }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const body = (await req.json().catch(() => null)) ?? {}
  const found = await findOpenRequest(id, identity.userId)
  if (!found) return NextResponse.json(NOT_FOUND, { status: 404 })
  const { request, people, me, unchanged, tell } = found

  let data: Prisma.MeetingUpdateManyMutationInput
  let message: string
  if (body.action === 'ACCEPT') {
    if (me.rsvp !== 'INVITED') return NextResponse.json({ error: 'The other person has to answer first' }, { status: 403 })
    // Say yes only to the time that was on the screen.
    if (body.date !== request.date.toISOString()) return NextResponse.json(CHANGED, { status: 409 })
    if (request.date.getTime() <= Date.now()) return NextResponse.json({ error: 'This time has passed. Suggest another time.' }, { status: 400 })
    data = { status: 'SCHEDULED', participants: JSON.stringify(people.map((p) => ({ ...p, rsvp: 'YES' }))) }
    message = `accepted the meeting "${request.title}" on ${when(request.date)}.`
  } else if (body.action === 'PROPOSE') {
    const time = readMeetingTime(body)
    if ('error' in time) return NextResponse.json({ error: time.error }, { status: 400 })
    data = { ...time, participants: proposedBy(people, identity.userId) }
    message = `suggests another time for the meeting "${request.title}": ${when(time.date)}.`
  } else if (body.action === 'DECLINE') {
    if (identity.role !== 'SUPERVISOR') return NextResponse.json({ error: 'Only the supervisor can say no' }, { status: 403 })
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : ''
    data = { status: 'DECLINED', notes: reason || null }
    message = `cannot meet about "${request.title}" on ${when(request.date)}.${reason ? ' Open the meetings to read why.' : ''}`
  } else {
    return NextResponse.json({ error: 'invalid action' }, { status: 400 })
  }

  const { count } = await db.meeting.updateMany({ where: unchanged, data })
  if (count === 0) return NextResponse.json(CHANGED, { status: 409 })
  await tell(message)
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['STUDENT'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const found = await findOpenRequest(id, identity.userId)
  if (!found) return NextResponse.json(NOT_FOUND, { status: 404 })
  const { count } = await db.meeting.deleteMany({ where: found.unchanged })
  if (count === 0) return NextResponse.json(CHANGED, { status: 409 })
  await found.tell(`does not need the meeting "${found.request.title}" on ${when(found.request.date)} any more.`)
  return NextResponse.json({ ok: true })
}
