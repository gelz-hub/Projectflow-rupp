import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const where: Record<string, unknown> = {}
  if (category) where.category = category
  const items = await db.galleryImage.findMany({ where, orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ items })
}
