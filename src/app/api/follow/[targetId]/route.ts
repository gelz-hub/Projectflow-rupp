import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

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
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { targetId } = await params
  // The follower is always the verified session user — never a body field.
  const followerId = identity.userId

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
