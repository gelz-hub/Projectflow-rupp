import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, verifyPassword } from '@/lib/password'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()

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
    const user = await db.user.findUnique({ where: { id } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    if (user.password) {
      if (!currentPassword || !verifyPassword(currentPassword, user.password)) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 401 })
      }
    }
    data.password = hashPassword(newPassword)
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  try {
    const updated = await db.user.update({
      where: { id },
      data,
      omit: { password: true },
    })
    return NextResponse.json({ item: updated })
  } catch {
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
  }
}
