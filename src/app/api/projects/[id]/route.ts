import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const item = await db.project.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json({ item })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const { status, progress, title, description } = body as {
    status?: string
    progress?: number
    title?: string
    description?: string
  }

  const existing = await db.project.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const data: Record<string, unknown> = {}
  if (typeof status === 'string') data.status = status
  if (typeof progress === 'number') data.progress = progress
  if (typeof title === 'string') data.title = title
  if (typeof description === 'string') data.description = description

  const item = await db.project.update({ where: { id }, data })
  return NextResponse.json({ item })
}
