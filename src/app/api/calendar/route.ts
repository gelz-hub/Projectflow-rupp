import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const where: Record<string, unknown> = {}
  if (from && to) {
    where.start = { gte: new Date(from), lte: new Date(to) }
  }
  const items = await db.calendarEvent.findMany({ where, orderBy: { start: 'asc' } })
  return NextResponse.json({ items })
}
