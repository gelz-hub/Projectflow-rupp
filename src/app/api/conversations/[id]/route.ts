import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerIdentity } from '@/lib/auth-server'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const conv = await db.conversation.findUnique({ where: { id } })
  if (!conv) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // Only a participant (or an admin) may read a conversation's messages.
  const identity = getServerIdentity(req)
  if (identity && identity.role !== 'ADMIN') {
    let isMember = false
    try {
      const parts = JSON.parse(conv.participants) as { id: string }[]
      isMember = parts.some((p) => p.id === identity.userId)
    } catch {
      isMember = false
    }
    if (!isMember) {
      return NextResponse.json({ error: 'You are not a participant in this conversation' }, { status: 403 })
    }
  }

  const messages = await db.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json({ item: conv, messages })
}
