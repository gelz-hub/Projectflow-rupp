import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const item = await db.meeting.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })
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
  if (!existing) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // --- Authorization: admin, or a participant of THIS meeting, only. -------
  //
  // Data-model caveat (confirmed against prisma/schema.prisma, both seed
  // scripts, and the live "Schedule meeting" creation flow): `participants`
  // is a JSON string of `{ name, avatar, rsvp }` records — there is no
  // `participant.id` / `participant.userId`, and `Meeting` itself has no
  // `ownerId`/`createdById` column either. An exact id-based membership
  // check is therefore not possible against the data as it exists today.
  //
  // As a temporary authorization strategy, we resolve the caller's own
  // display name and match it against `participant.name` — the same
  // name-based matching the codebase already relies on elsewhere (e.g.
  // scripts/rupp-demo/data.ts's meeting-reminder notification wiring). This
  // is deliberately not collision-proof: two participants sharing a display
  // name would be treated as interchangeable. A production version should
  // migrate `participants` to carry a real `userId` per entry so this can
  // become an exact, unambiguous match instead.
  if (identity.role !== 'ADMIN') {
    const caller = await db.user.findUnique({ where: { id: identity.userId } })
    let participants: Array<{ name?: string }> = []
    try {
      participants = existing.participants ? JSON.parse(existing.participants) : []
    } catch {
      // Malformed/legacy JSON — treat as no participants rather than throwing.
      participants = []
    }
    const isParticipant = !!caller && participants.some((p) => p?.name === caller.name)
    if (!isParticipant) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  }

  const item = await db.meeting.update({ where: { id }, data })
  return NextResponse.json({ item })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const { count } = await db.meeting.deleteMany({ where: { id } })
  return NextResponse.json(count ? { ok: true } : { error: 'not found' }, { status: count ? 200 : 404 })
}
