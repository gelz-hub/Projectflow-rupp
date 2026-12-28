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
  // Every notification belongs to one person. A notice for everybody is stored
  // once for each person (see the migration 20261229040000_people_by_id), so reading or removing it never
  // changes it for somebody else.
  const where: Record<string, unknown> = { recipientId: userId }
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
    where: { read: false, archived: false, recipientId: userId },
  })
  return NextResponse.json({ items, unreadCount })
}

export async function PATCH(req: NextRequest) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const userId = identity.userId
  const body = await req.json().catch(() => ({}))
  const { id, action } = body as {
    id?: string
    action: 'READ' | 'ARCHIVE' | 'UNARCHIVE' | 'DELETE' | 'READ_ALL' | 'CLEAR_ALL'
  }

  try {
    if (action === 'READ_ALL') {
      await db.notification.updateMany({ where: { recipientId: userId, read: false, archived: false }, data: { read: true } })
      return NextResponse.json({ ok: true })
    }
    if (action === 'CLEAR_ALL') {
      // A deleted reminder would be made again on the next check, so hide those.
      await db.notification.updateMany({
        where: { recipientId: userId, id: { startsWith: REMINDER_ID_PREFIX } },
        data: { archived: true, read: true },
      })
      await db.notification.deleteMany({
        where: { recipientId: userId, NOT: { id: { startsWith: REMINDER_ID_PREFIX } } },
      })
      return NextResponse.json({ ok: true })
    }

    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'id is required' }, { status: 400 })

    // updateMany/deleteMany make somebody else's id a silent no-op instead of a
    // Prisma "record not found" 500.
    const scope = { id, recipientId: userId }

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
