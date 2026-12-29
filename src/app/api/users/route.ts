import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'

const ROLE_VALUES = ['STUDENT', 'FACULTY', 'SUPERVISOR', 'ADMIN']

export async function GET(req: NextRequest) {
  // Directory browsing requires a session — closes an unauthenticated,
  // uncapped enumeration of every user's email address.
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const role = searchParams.get('role')
  const departmentId = searchParams.get('departmentId')
  const supervisorId = searchParams.get('supervisorId')
  const q = searchParams.get('q')?.trim()
  const limit = Math.min(Number(searchParams.get('limit') || '50'), 100)

  // Removed people are only for the admin, who can restore them.
  const removed = searchParams.get('removed') === 'true'
  if (removed && identity.role !== 'ADMIN') return NextResponse.json({ error: 'You do not have permission to perform this action' }, { status: 403 })

  const where: Record<string, unknown> = { removedAt: removed ? { not: null } : null }
  if (role) where.role = role
  if (departmentId) where.departmentId = departmentId
  if (supervisorId) where.supervisorId = supervisorId
  if (q) where.name = { contains: q, mode: 'insensitive' }

  const items = await db.user.findMany({ where, take: limit, orderBy: { name: 'asc' }, omit: { password: true } })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { name, email, role, password, departmentId, supervisorId, title } = body as {
    name?: string
    email?: string
    role?: string
    password?: string
    departmentId?: string
    supervisorId?: string
    title?: string
  }

  if (!name?.trim() || !email?.trim() || !role) {
    return NextResponse.json({ error: 'name, email, and role are required' }, { status: 400 })
  }
  if (!ROLE_VALUES.includes(role)) {
    return NextResponse.json({ error: `role must be one of ${ROLE_VALUES.join(', ')}` }, { status: 400 })
  }

  const normalizedEmail = email.toLowerCase().trim()
  const existing = await db.user.findUnique({ where: { email: normalizedEmail } })
  if (existing) {
    return NextResponse.json({ error: existing.removedAt ? `This email belongs to ${existing.name}, who was removed. Restore them in Users, Removed.` : 'A user with this email already exists' }, { status: 409 })
  }

  if (departmentId) {
    const dept = await db.department.findUnique({ where: { id: departmentId } })
    if (!dept) return NextResponse.json({ error: 'department not found' }, { status: 400 })
  }
  if (supervisorId) {
    const sup = await db.user.findUnique({ where: { id: supervisorId } })
    if (!sup || sup.removedAt) return NextResponse.json({ error: 'supervisor not found' }, { status: 400 })
  }

  const item = await db.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      role,
      password: password?.trim() ? hashPassword(password.trim()) : null,
      departmentId: departmentId || null,
      supervisorId: supervisorId || null,
      title: title?.trim() || null,
      avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(name.trim())}&radius=50`,
    },
    omit: { password: true },
  })
  return NextResponse.json({ item }, { status: 201 })
}
