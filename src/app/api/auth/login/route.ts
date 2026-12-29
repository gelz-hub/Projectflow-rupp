import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyPassword } from '@/lib/password'
import { createSessionToken, SESSION_COOKIE } from '@/lib/session'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { LOGIN_CAPABLE_ROLES } from '@/lib/active-user'
import type { Role } from '@/lib/store'

export async function POST(req: NextRequest) {
  // Blunt brute-force: 10 attempts per IP per minute.
  const limit = rateLimit(`login:${clientIp(req)}`, 10, 60_000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const { email, password, rememberMe } = await req.json().catch(() => ({}))
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
  }
  const user = await db.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    omit: { password: false },
  })
  if (!user || !user.password || !verifyPassword(password, user.password)) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }
  // Only after the password, so nobody can find out who was removed.
  if (user.removedAt) {
    return NextResponse.json({ error: 'Your account was removed. Contact the IT office.' }, { status: 403 })
  }
  if (!LOGIN_CAPABLE_ROLES.includes(user.role)) {
    return NextResponse.json({ error: 'Your account role does not have platform access. Contact the IT office.' }, { status: 403 })
  }

  const { token, maxAge } = await createSessionToken({ sub: user.id, role: user.role as Role, version: user.sessionVersion }, !!rememberMe)

  const res = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      title: user.title,
      departmentId: user.departmentId,
    },
  })
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge,
  })
  return res
}
