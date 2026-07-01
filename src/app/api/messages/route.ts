import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { conversationId, senderId, senderName, senderAvatar, body: msgBody } = body
  if (!conversationId || !senderId || !msgBody) {
    return NextResponse.json({ error: 'conversationId, senderId, and body are required' }, { status: 400 })
  }

  const msg = await db.message.create({
    data: {
      conversationId,
      senderId,
      senderName,
      senderAvatar,
      body: msgBody,
    },
  })

  await db.conversation.update({
    where: { id: conversationId },
    data: {
      lastMessage: msgBody,
      lastMessageAt: msg.createdAt,
      lastSenderId: senderId,
    },
  })

  return NextResponse.json({ item: { ...msg, createdAt: msg.createdAt.toISOString() } })
}
