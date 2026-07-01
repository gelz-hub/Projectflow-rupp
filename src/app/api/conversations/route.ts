import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const userId = searchParams.get('userId')
  if (!userId) return NextResponse.json({ items: [] })

  // Fetch all conversations that include this user
  const all = await db.conversation.findMany({ orderBy: { lastMessageAt: 'desc' } })
  const items = all.filter((c) => {
    try {
      const participants = JSON.parse(c.participants) as { id: string }[]
      return participants.some((p) => p.id === userId)
    } catch {
      return false
    }
  })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { participants, type = 'DIRECT', title, projectId } = body
  if (!participants || !Array.isArray(participants) || participants.length < 2) {
    return NextResponse.json({ error: 'At least 2 participants required' }, { status: 400 })
  }

  // For DIRECT conversations, check if one already exists between these 2 users
  if (type === 'DIRECT' && participants.length === 2) {
    const existing = await db.conversation.findMany()
    const found = existing.find((c) => {
      if (c.type !== 'DIRECT') return false
      try {
        const p = JSON.parse(c.participants) as { id: string }[]
        if (p.length !== 2) return false
        return p.some((x) => x.id === participants[0].id) && p.some((x) => x.id === participants[1].id)
      } catch {
        return false
      }
    })
    if (found) return NextResponse.json({ item: found, existed: true })
  }

  const conv = await db.conversation.create({
    data: {
      type,
      title,
      projectId,
      participants: JSON.stringify(participants),
    },
  })
  return NextResponse.json({ item: conv, existed: false })
}
