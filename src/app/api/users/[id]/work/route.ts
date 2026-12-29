import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { countOpenWork } from '@/lib/user-admin'

/* GET /api/users/[id]/work: what somebody else must take over before this person is removed. */

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity
  return NextResponse.json(await countOpenWork(db, (await params).id))
}
