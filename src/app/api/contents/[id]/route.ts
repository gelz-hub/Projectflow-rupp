import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const item = await db.content.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const comments = await db.comment.findMany({ where: { contentId: id }, orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ item, comments })
}
