import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { withStatus } from '@/lib/project-status'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Support lookup by either id (cuid) or slug — seed data uses slug for departmentId on related rows.
  const item = await db.department.findFirst({
    where: { OR: [{ id }, { slug: id }] },
  })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // Sub-entities may store departmentId as either the dept's cuid id or its slug.
  const subWhere = { OR: [{ departmentId: item.id }, { departmentId: item.slug }] }

  const [faculty, students, projects, news] = await Promise.all([
    db.user.findMany({ where: { ...subWhere, role: 'FACULTY' }, omit: { password: true } }),
    db.user.findMany({ where: { ...subWhere, role: 'STUDENT' }, take: 8, omit: { password: true } }),
    db.project.findMany({ where: subWhere, take: 6, orderBy: { createdAt: 'desc' } }),
    db.content.findMany({ where: subWhere, take: 4, orderBy: { createdAt: 'desc' } }),
  ])

  // Resolve Head of Department: explicit headId or first faculty member.
  const headId = item.headId
  const head =
    (headId ? faculty.find((f) => f.id === headId) : undefined) ?? faculty[0] ?? null

  return NextResponse.json({ item, faculty, students, projects: projects.map((p) => withStatus(p)), news, head })
}
