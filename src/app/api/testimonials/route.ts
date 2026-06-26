import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const items = await db.testimonial.findMany()
  return NextResponse.json({ items })
}
