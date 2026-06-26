import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type')
  const featured = searchParams.get('featured')
  const limit = Number(searchParams.get('limit') || '50')
  const departmentId = searchParams.get('departmentId')

  const where: Record<string, unknown> = {}
  if (type) where.type = type
  if (featured === 'true') where.featured = true
  if (departmentId) where.departmentId = departmentId

  const items = await db.content.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const item = await db.content.create({ data: body })
  return NextResponse.json(item)
}
