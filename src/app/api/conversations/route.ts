import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'

export async function GET(req: NextRequest) {
  // Requires a real session — no falling back to a client-supplied ?userId=,
  // which would leak another user's conversation list/previews.
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const userId = identity.userId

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
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { participants, type = 'DIRECT', title, projectId } = body
  if (!participants || !Array.isArray(participants) || participants.length < 2) {
    return NextResponse.json({ error: 'At least 2 participants required' }, { status: 400 })
  }
  // The creator must be one of the participants — no creating conversations
  // between two other people.
  if (identity.role !== 'ADMIN' && !participants.some((p: { id?: string }) => p?.id === identity.userId)) {
    return NextResponse.json({ error: 'You must be a participant in the conversation you create' }, { status: 403 })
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

  // An old conversation stays readable, but nobody can start one with a removed person.
  const ids = participants.flatMap((p: { id?: unknown }) => (typeof p?.id === 'string' ? [p.id] : []))
  if ((await db.user.count({ where: { id: { in: ids }, removedAt: { not: null } } })) > 0) {
    return NextResponse.json({ error: 'This person no longer has an account' }, { status: 400 })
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
