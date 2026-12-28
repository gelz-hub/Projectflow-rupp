import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { withStatus } from '@/lib/project-status'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // A profile holds an email address, so it is for signed-in people only.
  if (!getServerIdentity(req)) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const item = await db.user.findUnique({ where: { id }, omit: { password: true } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // Fetch projects where this user is a team member OR is the supervisor
  const projects = await db.project.findMany({
    where: { OR: [{ supervisorId: id }, { members: { some: { studentId: id } } }] },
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
  const submissionsCount = await db.submission.count({ where: { studentId: id, status: { not: 'DRAFT' } } })

  return NextResponse.json({ item, projects: projects.map((p) => withStatus(p)), supervisor, followersCount, followingCount, submissionsCount })
}

/**
 * Assigns (or clears) a student's supervisor — an Admin's "Assign
 * supervisors" action (formerly a dedicated Coordinator role's responsibility;
 * that role was removed and this action folded into Admin). Intentionally
 * narrow (only supervisorId), unlike the broader self-service
 * PUT /api/users/[id]/profile.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const body = await req.json().catch(() => ({}))
  const { supervisorId } = body as { supervisorId?: string | null }

  if (supervisorId === undefined) {
    return NextResponse.json({ error: 'supervisorId is required (use null to unassign)' }, { status: 400 })
  }
  if (supervisorId) {
    const sup = await db.user.findUnique({ where: { id: supervisorId } })
    if (!sup || !['SUPERVISOR', 'ADMIN'].includes(sup.role)) {
      return NextResponse.json({ error: 'supervisorId must reference a real supervisor' }, { status: 400 })
    }
  }

  const item = await db.user.update({ where: { id }, data: { supervisorId }, omit: { password: true } })
  return NextResponse.json({ item })
}
