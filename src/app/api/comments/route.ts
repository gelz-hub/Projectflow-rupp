import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const { contentId, authorName, authorAvatar, body: text, parentId } = body as {
    contentId?: string
    authorName?: string
    authorAvatar?: string
    body?: string
    parentId?: string
  }

  if (!contentId || !text?.trim()) {
    return NextResponse.json({ error: 'contentId and body are required' }, { status: 400 })
  }

  const content = await db.content.findUnique({ where: { id: contentId } })
  if (!content) return NextResponse.json({ error: 'content not found' }, { status: 404 })

  const item = await db.comment.create({
    data: {
      contentId,
      authorName: authorName?.trim() || 'Anonymous',
      authorAvatar,
      body: text.trim(),
      parentId,
    },
  })
  return NextResponse.json(item)
}
