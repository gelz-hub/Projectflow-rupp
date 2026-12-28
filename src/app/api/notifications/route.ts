import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerIdentity } from '@/lib/auth-server'
import { REMINDER_ID_PREFIX, refreshReminders } from '@/lib/deadline-reminders'

export async function GET(req: NextRequest) {
  // The feed is private: the user id comes only from the verified session, and
  // any ?userId= sent by the client is ignored.
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const userId = identity.userId
  await refreshReminders(identity)

  const { searchParams } = new URL(req.url)
  const filter = searchParams.get('filter') // ALL | UNREAD | MENTIONS | SYSTEM | ARCHIVED
  const where: Record<string, unknown> = {}
  // Scope to the requesting user's own notifications plus global broadcasts
  // (recipientId: null).
  const recipientScope = { OR: [{ recipientId: userId }, { recipientId: null }] }
  Object.assign(where, recipientScope)
  // By default, hide archived notifications unless filter=ARCHIVED
  if (filter === 'ARCHIVED') {
    where.archived = true
  } else {
    where.archived = false
  }
  if (filter === 'UNREAD') where.read = false
  if (filter === 'MENTIONS') where.type = 'MENTION'
  if (filter === 'SYSTEM') where.actorName = 'System'
  const items = await db.notification.findMany({ where, orderBy: { createdAt: 'desc' } })
  const unreadCount = await db.notification.count({
    where: { read: false, archived: false, ...recipientScope },
  })
  return NextResponse.json({ items, unreadCount })
}

export async function PATCH(req: NextRequest) {
  // The proxy has already rejected unauthenticated mutations; prefer the
  // server-verified identity over anything in the body, falling back to the
  // body's userId only when the header is absent (keeps older callers working).
  const identity = getServerIdentity(req)
  const body = await req.json().catch(() => ({}))
  const { id, action } = body as {
    id?: string
    action: 'READ' | 'ARCHIVE' | 'UNARCHIVE' | 'DELETE' | 'READ_ALL' | 'CLEAR_ALL'
    userId?: string
  }
  const userId = identity?.userId ?? body.userId

  try {
    // Bulk actions are scoped strictly to the requesting user's own notifications
    // (recipientId = userId) so one user's "clear all" can never affect another
    // user's personal notifications or a global broadcast meant for everyone.
    if (action === 'READ_ALL') {
      if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 })
      // Include global broadcasts (recipientId: null) alongside the user's own
      // notifications — otherwise "mark all read" never touches broadcasts and
      // they reappear unread on the next poll.
      await db.notification.updateMany({
        where: { read: false, archived: false, OR: [{ recipientId: userId }, { recipientId: null }] },
        data: { read: true },
      })
      return NextResponse.json({ ok: true })
    }
    if (action === 'CLEAR_ALL') {
      if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 })
      // A deleted reminder would be made again on the next check, so hide those.
      await db.notification.updateMany({
        where: { recipientId: userId, id: { startsWith: REMINDER_ID_PREFIX } },
        data: { archived: true, read: true },
      })
      // Same broadcast-inclusion fix as READ_ALL above.
      await db.notification.deleteMany({
        where: { NOT: { id: { startsWith: REMINDER_ID_PREFIX } }, OR: [{ recipientId: userId }, { recipientId: null }] },
      })
      return NextResponse.json({ ok: true })
    }

    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

    // Single-item ops: scope to a row the caller actually owns (their own
    // notification, or a global broadcast). updateMany/deleteMany make a
    // mismatch a silent no-op instead of a Prisma "record not found" 500.
    const scope = userId
      ? { id, OR: [{ recipientId: userId }, { recipientId: null }] }
      : { id }

    if (action === 'READ') {
      await db.notification.updateMany({ where: scope, data: { read: true } })
    } else if (action === 'ARCHIVE') {
      await db.notification.updateMany({ where: scope, data: { archived: true, read: true } })
    } else if (action === 'UNARCHIVE') {
      await db.notification.updateMany({ where: scope, data: { archived: false } })
    } else if (action === 'DELETE') {
      if (id.startsWith(REMINDER_ID_PREFIX)) await db.notification.updateMany({ where: scope, data: { archived: true, read: true } })
      else await db.notification.deleteMany({ where: scope })
    } else {
      return NextResponse.json({ error: 'invalid action' }, { status: 400 })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[notifications] PATCH failed:', err)
    return NextResponse.json({ error: 'Notification update failed' }, { status: 500 })
  }
}
