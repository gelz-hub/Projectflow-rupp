import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const item = await db.user.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // Fetch projects where this user is a team member OR is the supervisor
  const allProjects = await db.project.findMany()
  const projects = allProjects.filter((p) => {
    if (p.supervisorId === id) return true
    try {
      const members = JSON.parse(p.teamMembers || '[]') as Array<{ name?: string }>
      // Match by name since teamMembers stores names, not IDs
      return members.some((m) => m.name === item.name)
    } catch {
      return false
    }
  })

  // Fetch supervisor info if the user has a supervisorId
  let supervisor: { id: string; name: string; avatar: string | null; title: string | null } | null = null
  if (item.supervisorId) {
    const sup = await db.user.findUnique({ where: { id: item.supervisorId } })
    if (sup) supervisor = { id: sup.id, name: sup.name, avatar: sup.avatar, title: sup.title }
  }

  // Fetch follow counts
  const followersCount = await db.follow.count({ where: { followingId: id } })
  const followingCount = await db.follow.count({ where: { followerId: id } })

  // Fetch submissions count for this user (as student)
  const submissionsCount = await db.submission.count({ where: { studentId: id } })

  return NextResponse.json({ item, projects, supervisor, followersCount, followingCount, submissionsCount })
}
