import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type')
  const featured = searchParams.get('featured')
  const limit = Number(searchParams.get('limit') || '50')
  // Note: Content has no departmentId column (see docs/DATABASE_GUIDE.md) —
  // it uses a free-text `category` field instead, so there is intentionally
  // no departmentId filter here.

  const where: Record<string, unknown> = {}
  if (type) where.type = type
  if (featured === 'true') where.featured = true

  const items = await db.content.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
  return NextResponse.json({ items })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const body = await req.json().catch(() => ({}))
  const { type, title, slug, excerpt, body: text, coverImage, authorName } = body as {
    type?: string
    title?: string
    slug?: string
    excerpt?: string
    body?: string
    coverImage?: string
    authorName?: string
  }

  if (!type || !title?.trim() || !slug?.trim() || !excerpt?.trim() || !text?.trim() || !coverImage?.trim() || !authorName?.trim()) {
    return NextResponse.json(
      { error: 'type, title, slug, excerpt, body, coverImage, and authorName are required' },
      { status: 400 }
    )
  }

  const existing = await db.content.findUnique({ where: { slug: slug.trim() } })
  if (existing) return NextResponse.json({ error: 'slug already in use' }, { status: 409 })

  const item = await db.content.create({
    data: { ...body, title: title.trim(), slug: slug.trim(), excerpt: excerpt.trim(), body: text.trim(), authorName: authorName.trim() },
  })
  return NextResponse.json(item)
}
