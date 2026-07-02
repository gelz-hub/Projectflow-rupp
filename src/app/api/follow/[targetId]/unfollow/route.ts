import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest, { params }: { params: Promise<{ targetId: string }> }) {
  const { targetId } = await params
  const body = await req.json().catch(() => ({}))
  const followerId = body.followerId || req.headers.get('x-user-id')

  if (!followerId) {
    return NextResponse.json({ error: 'followerId is required' }, { status: 400 })
  }

  await db.follow.deleteMany({
    where: { followerId, followingId: targetId },
  })

  const followers = await db.follow.count({ where: { followingId: targetId } })
  return NextResponse.json({ isFollowing: false, followers })
}
