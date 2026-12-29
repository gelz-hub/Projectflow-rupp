import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Support lookup by either id (cuid) or slug — seed data uses slug for departmentId on related rows.
  const item = await db.department.findFirst({
    where: { OR: [{ id }, { slug: id }] },
  })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // Sub-entities may store departmentId as either the dept's cuid id or its slug.
  const subWhere = { OR: [{ departmentId: item.id }, { departmentId: item.slug }] }

  // This page is public, so only what it shows is sent: no email addresses,
  // and no names of students.
  const [faculty, projects, news] = await Promise.all([
    db.user.findMany({
      where: { ...subWhere, role: 'FACULTY', removedAt: null },
      select: { id: true, name: true, avatar: true, title: true },
    }),
    db.project.findMany({
      where: { ...subWhere, archived: false },
      take: 6,
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, deadline: true, supervisorName: true, _count: { select: { members: true } } },
    }),
    db.content.findMany({ where: subWhere, take: 4, orderBy: { createdAt: 'desc' }, select: { id: true, title: true, createdAt: true } }),
  ])

  return NextResponse.json({ item, faculty, projects: projects.map(({ _count, ...p }) => ({ ...p, teamSize: _count.members })), news })
}
