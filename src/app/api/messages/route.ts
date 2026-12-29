import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { conversationId, body: msgBody } = body as { conversationId?: string; body?: string }

  if (!conversationId || !msgBody?.trim()) {
    return NextResponse.json({ error: 'conversationId and body are required' }, { status: 400 })
  }

  const conv = await db.conversation.findUnique({ where: { id: conversationId } })
  if (!conv) return NextResponse.json({ error: 'conversation not found' }, { status: 404 })

  // The sender must be a participant — identity comes from the verified session,
  // never from the request body, so messages can't be spoofed as another user.
  let parts: { id: string; name: string; avatar?: string | null }[] = []
  try {
    parts = JSON.parse(conv.participants)
  } catch {
    return NextResponse.json({ error: 'conversation is corrupt' }, { status: 500 })
  }
  const me = parts.find((p) => p.id === identity.userId)
  if (!me) {
    return NextResponse.json({ error: 'You are not a participant in this conversation' }, { status: 403 })
  }

  const others = parts.filter((p) => p.id !== me.id).map((p) => p.id)
  if (others.length > 0 && (await db.user.count({ where: { id: { in: others }, removedAt: null } })) === 0) {
    return NextResponse.json({ error: 'This person no longer has an account' }, { status: 400 })
  }

  const text = msgBody.trim()

  // Create the message and bump the conversation summary atomically, so a
  // failure can't leave an orphan message with a stale conversation preview.
  const [msg] = await db.$transaction([
    db.message.create({
      data: {
        conversationId,
        senderId: me.id,
        senderName: me.name,
        senderAvatar: me.avatar ?? null,
        body: text,
      },
    }),
    db.conversation.update({
      where: { id: conversationId },
      data: { lastMessage: text, lastMessageAt: new Date(), lastSenderId: me.id },
    }),
  ])

  return NextResponse.json({ item: { ...msg, createdAt: msg.createdAt.toISOString() } })
}
