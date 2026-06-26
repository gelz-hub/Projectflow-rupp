import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const [students, projects, departments, publications, events, news] = await Promise.all([
    db.user.count({ where: { role: 'STUDENT' } }),
    db.project.count(),
    db.department.count(),
    db.department.aggregate({ _sum: { publicationCount: true } }),
    db.content.count({ where: { type: 'EVENT' } }),
    db.content.count({ where: { type: 'NEWS' } }),
  ])

  // Contribution heatmap (mock 53 weeks x 7 days)
  const today = new Date()
  const heatmap: { date: string; count: number }[] = []
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const count = Math.floor(Math.abs(Math.sin(i * 0.3) * 8) + Math.random() * 4)
    heatmap.push({ date: d.toISOString().slice(0, 10), count })
  }

  // Weekly activity bars
  const weekly = Array.from({ length: 12 }, (_, i) => ({
    week: `W${i + 1}`,
    commits: Math.floor(20 + Math.random() * 80),
    reviews: Math.floor(5 + Math.random() * 30),
    submissions: Math.floor(3 + Math.random() * 20),
  }))

  // Submission trend (monthly)
  const monthly = Array.from({ length: 12 }, (_, i) => ({
    month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i],
    submissions: Math.floor(40 + Math.random() * 60),
    approvals: Math.floor(20 + Math.random() * 50),
  }))

  // Status distribution (donut)
  const projectsAll = await db.project.findMany()
  const statusDist = ['IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'OVERDUE'].map((s) => ({
    name: s,
    value: projectsAll.filter((p) => p.status === s).length,
  }))

  // Department distribution
  const deptDist = (await db.department.findMany()).map((d) => ({
    name: d.name,
    students: d.studentCount,
    projects: d.projectCount,
    publications: d.publicationCount,
  }))

  return NextResponse.json({
    stats: {
      students,
      projects,
      departments,
      publications: publications._sum.publicationCount || 0,
      events,
      news,
    },
    heatmap,
    weekly,
    monthly,
    statusDist,
    deptDist,
  })
}
