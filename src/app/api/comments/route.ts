import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { contentId, body: text, parentId } = body as {
    contentId?: string
    body?: string
    parentId?: string
  }

  if (!contentId || !text?.trim()) {
    return NextResponse.json({ error: 'contentId and body are required' }, { status: 400 })
  }

  const content = await db.content.findUnique({ where: { id: contentId } })
  if (!content) return NextResponse.json({ error: 'content not found' }, { status: 404 })

  // The comment's author is the verified session user — not a spoofable body field.
  const author = await db.user.findUnique({ where: { id: identity.userId } })

  // A reply's parent must be a real comment on the *same* content item.
  let resolvedParentId: string | null = null
  if (parentId) {
    const parent = await db.comment.findUnique({ where: { id: parentId } })
    if (parent && parent.contentId === contentId) resolvedParentId = parent.id
  }

  const item = await db.comment.create({
    data: {
      contentId,
      authorName: author?.name || 'Anonymous',
      authorAvatar: author?.avatar ?? null,
      body: text.trim(),
      parentId: resolvedParentId,
    },
  })
  return NextResponse.json(item)
}
