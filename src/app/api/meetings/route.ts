import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const items = await db.meeting.findMany({ orderBy: { date: 'asc' } })
  return NextResponse.json({ items })
}
