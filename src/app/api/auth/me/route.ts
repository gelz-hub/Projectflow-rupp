import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const id = req.headers.get('x-user-id')
  if (!id) return NextResponse.json({ user: null })
  const user = await db.user.findUnique({ where: { id } })
  if (!user) return NextResponse.json({ user: null })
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
