import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/password'
import { forgetActiveRole } from '@/lib/active-user'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params

  // A user may only edit their own profile; an admin may edit anyone's.
  if (identity.userId !== id && identity.role !== 'ADMIN') {
    return NextResponse.json({ error: 'You can only edit your own profile' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))

  const allowedFields = [
    'name', 'avatar', 'title', 'bio', 'coverImage', 'location',
    'github', 'linkedin', 'portfolio', 'skills', 'languages',
  ]

  const data: Record<string, unknown> = {}
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      data[field] = body[field]
    }
  }

  // Password change is handled separately from the blind field-passthrough above,
  // since it requires verifying the current password and hashing the new one.
  const { currentPassword, newPassword } = body as { currentPassword?: string; newPassword?: string }
  if (newPassword !== undefined) {
    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters' }, { status: 400 })
    }
    const user = await db.user.findUnique({ where: { id }, omit: { password: false } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    // A user changing their OWN password must prove they know the current one
    // (or, for an account that has never had one, this is a legitimate first-set).
    // An admin resetting someone else's password does not need the old one.
    if (identity.userId === id) {
      if (user.password && (!currentPassword || !verifyPassword(currentPassword, user.password))) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 })
      }
    }
    data.password = hashPassword(newPassword)
    // A new password from an admin ends the person's open sessions.
    if (identity.userId !== id) data.sessionVersion = { increment: 1 }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  try {
    const updated = await db.user.update({
      where: { id },
      data,
    })
    if (data.sessionVersion) forgetActiveRole(id)
    return NextResponse.json({ item: updated })
  } catch (err) {
    console.error('[users/profile] PUT failed:', err)
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}
