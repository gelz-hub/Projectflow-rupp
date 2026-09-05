import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ targetId: string }> }) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { targetId } = await params
  const followerId = identity.userId

  await db.follow.deleteMany({
    where: { followerId, followingId: targetId },
  })

  const followers = await db.follow.count({ where: { followingId: targetId } })
  return NextResponse.json({ isFollowing: false, followers })
}
