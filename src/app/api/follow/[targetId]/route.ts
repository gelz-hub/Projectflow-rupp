import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest, { params }: { params: Promise<{ targetId: string }> }) {
  const { targetId } = await params
  const followerId = req.headers.get('x-user-id') || new URL(req.url).searchParams.get('followerId')

  const [followers, following, isFollowing] = await Promise.all([
    db.follow.count({ where: { followingId: targetId } }),
    db.follow.count({ where: { followerId: targetId } }),
    followerId
      ? db.follow.findUnique({ where: { followerId_followingId: { followerId, followingId: targetId } } })
      : null,
  ])

  return NextResponse.json({
    followers,
    following,
    isFollowing: !!isFollowing,
  })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ targetId: string }> }) {
  const { targetId } = await params
  const body = await req.json().catch(() => ({}))
  const followerId = body.followerId || req.headers.get('x-user-id')

  if (!followerId) {
    return NextResponse.json({ error: 'followerId is required' }, { status: 400 })
  }
  if (followerId === targetId) {
    return NextResponse.json({ error: 'You cannot follow yourself' }, { status: 400 })
  }

  try {
    await db.follow.upsert({
      where: { followerId_followingId: { followerId, followingId: targetId } },
      update: {},
      create: { followerId, followingId: targetId },
    })
  } catch {
    // already following — ignore
  }

  const followers = await db.follow.count({ where: { followingId: targetId } })
  return NextResponse.json({ isFollowing: true, followers })
}
