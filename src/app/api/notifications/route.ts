import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const filter = searchParams.get('filter') // ALL | UNREAD | MENTIONS | SYSTEM | ARCHIVED
  const where: Record<string, unknown> = {}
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
  const unreadCount = await db.notification.count({ where: { read: false, archived: false } })
  return NextResponse.json({ items, unreadCount })
}

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const { id, action } = body as { id: string; action: 'READ' | 'ARCHIVE' | 'UNARCHIVE' | 'DELETE' | 'READ_ALL' | 'CLEAR_ALL' }
  if (action === 'READ_ALL') {
    await db.notification.updateMany({ where: { read: false, archived: false }, data: { read: true } })
    return NextResponse.json({ ok: true })
  }
  if (action === 'CLEAR_ALL') {
    await db.notification.deleteMany({})
    return NextResponse.json({ ok: true })
  }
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
