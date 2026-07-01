import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const { email, password } = await req.json()
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
  }
  const user = await db.user.findUnique({ where: { email: email.toLowerCase().trim() } })
  if (!user || user.password !== password) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }
  // Only STUDENT, SUPERVISOR, ADMIN roles can log in
  if (!['STUDENT', 'SUPERVISOR', 'ADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'Your account role does not have platform access. Contact the IT office.' }, { status: 403 })
  }
  return NextResponse.json({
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
}
