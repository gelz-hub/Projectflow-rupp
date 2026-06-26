import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const item = await db.comment.create({
    data: {
      contentId: body.contentId,
      authorName: body.authorName || 'Anonymous',
      authorAvatar: body.authorAvatar,
      body: body.body,
      parentId: body.parentId,
    },
  })
  return NextResponse.json(item)
}
