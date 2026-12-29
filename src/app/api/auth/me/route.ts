import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifySessionToken, SESSION_COOKIE } from '@/lib/session'

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value
  if (!token) return NextResponse.json({ user: null })

  const session = await verifySessionToken(token)
  if (!session) return NextResponse.json({ user: null })

  const user = await db.user.findUnique({ where: { id: session.sub } })
  if (!user || user.removedAt || user.sessionVersion !== session.version) return NextResponse.json({ user: null })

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
