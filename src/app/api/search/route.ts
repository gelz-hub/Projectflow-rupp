import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { FACULTY_ROLE_LABEL } from '@/lib/constants'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') || '').toLowerCase().trim()
  if (!q) return NextResponse.json({ results: [] })

  const [students, projects, departments, faculty, news, events, research] = await Promise.all([
    db.user.findMany({ where: { role: 'STUDENT', removedAt: null, name: { contains: q } }, take: 5, omit: { password: true } }),
    db.project.findMany({ where: { title: { contains: q } }, take: 5 }),
    db.department.findMany({ where: { name: { contains: q } }, take: 3 }),
    db.user.findMany({ where: { role: 'FACULTY', removedAt: null, name: { contains: q } }, take: 3, omit: { password: true } }),
    db.content.findMany({ where: { type: 'NEWS', title: { contains: q } }, take: 3 }),
    db.content.findMany({ where: { type: 'EVENT', title: { contains: q } }, take: 3 }),
    db.content.findMany({ where: { type: 'RESEARCH', title: { contains: q } }, take: 3 }),
  ])

  return NextResponse.json({
    results: [
      { group: 'Students', items: students.map((s) => ({ id: s.id, title: s.name, subtitle: s.title || '', view: 'student-profile', params: { id: s.id } })) },
      { group: 'Projects', items: projects.map((p) => ({ id: p.id, title: p.title, subtitle: p.description, view: 'project-detail', params: { id: p.id } })) },
      { group: 'Departments', items: departments.map((d) => ({ id: d.id, title: d.name, subtitle: d.description, view: 'department-detail', params: { id: d.id } })) },
      { group: `${FACULTY_ROLE_LABEL}s`, items: faculty.map((f) => ({ id: f.id, title: f.name, subtitle: f.title || '', view: 'student-profile', params: { id: f.id } })) },
      { group: 'News', items: news.map((c) => ({ id: c.id, title: c.title, subtitle: c.excerpt, view: 'news-detail', params: { id: c.id } })) },
      { group: 'Events', items: events.map((c) => ({ id: c.id, title: c.title, subtitle: c.excerpt, view: 'news-detail', params: { id: c.id } })) },
      { group: 'Research', items: research.map((c) => ({ id: c.id, title: c.title, subtitle: c.excerpt, view: 'news-detail', params: { id: c.id } })) },
    ].filter((g) => g.items.length > 0),
  })
}
