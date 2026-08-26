import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const filter = searchParams.get('filter') // ALL | UNREAD | MENTIONS | SYSTEM | ARCHIVED
  const userId = searchParams.get('userId')
  const where: Record<string, unknown> = {}
  // Scope to the requesting user's own notifications plus global broadcasts
  // (recipientId: null). Without a userId, fall back to global-only so an
  // unauthenticated/unspecified caller never sees another user's personal feed.
  const recipientScope = userId ? { OR: [{ recipientId: userId }, { recipientId: null }] } : { recipientId: null }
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
  const body = await req.json()
  const { id, action, userId } = body as {
    id?: string
    action: 'READ' | 'ARCHIVE' | 'UNARCHIVE' | 'DELETE' | 'READ_ALL' | 'CLEAR_ALL'
    userId?: string
  }
  // Bulk actions are scoped strictly to the requesting user's own notifications
  // (recipientId = userId) so one user's "clear all" can never affect another
  // user's personal notifications or a global broadcast meant for everyone.
  if (action === 'READ_ALL') {
    if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    await db.notification.updateMany({ where: { read: false, archived: false, recipientId: userId }, data: { read: true } })
    return NextResponse.json({ ok: true })
  }
  if (action === 'CLEAR_ALL') {
    if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    await db.notification.deleteMany({ where: { recipientId: userId } })
    return NextResponse.json({ ok: true })
  }
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
  if (action === 'READ') {
    await db.notification.update({ where: { id }, data: { read: true } })
    return NextResponse.json({ ok: true })
  }
  if (action === 'ARCHIVE') {
    await db.notification.update({ where: { id }, data: { archived: true, read: true } })
    return NextResponse.json({ ok: true })
  }
  if (action === 'UNARCHIVE') {
    await db.notification.update({ where: { id }, data: { archived: false } })
    return NextResponse.json({ ok: true })
  }
  if (action === 'DELETE') {
    await db.notification.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'invalid action' }, { status: 400 })
}
