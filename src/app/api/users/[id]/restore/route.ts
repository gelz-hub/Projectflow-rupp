import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { forgetActiveRole } from '@/lib/active-user'

/* POST /api/users/[id]/restore: an admin undoes "Remove user". */

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const { count } = await db.user.updateMany({ where: { id }, data: { removedAt: null } })
  if (count === 0) return NextResponse.json({ error: 'not found' }, { status: 404 })
  forgetActiveRole(id)
  return NextResponse.json({ ok: true })
}
