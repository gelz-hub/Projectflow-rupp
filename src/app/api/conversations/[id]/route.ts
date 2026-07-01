import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const conv = await db.conversation.findUnique({ where: { id } })
  if (!conv) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const messages = await db.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ item: conv, messages })
}
