import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const role = searchParams.get('role')
  const departmentId = searchParams.get('departmentId')
  const supervisorId = searchParams.get('supervisorId')
  const limit = Number(searchParams.get('limit') || '50')

  const where: Record<string, unknown> = {}
  if (role) where.role = role
  if (departmentId) where.departmentId = departmentId
  if (supervisorId) where.supervisorId = supervisorId

  const items = await db.user.findMany({ where, take: limit, orderBy: { name: 'asc' } })
  return NextResponse.json({ items })
}
