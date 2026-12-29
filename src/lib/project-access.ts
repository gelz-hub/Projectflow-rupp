import { NextRequest, NextResponse } from 'next/server'
import type { Project } from '@prisma/client'
import { db } from '@/lib/db'
import { getServerIdentity, type ServerIdentity } from '@/lib/auth-server'

/** What somebody is to one project. Everybody else sees only its public page. */
export type ProjectPart = 'supervisor' | 'member' | 'admin'

export interface ProjectAccess { identity: ServerIdentity; project: Project; part: ProjectPart }

/**
 * The project, for the people on it. `allowed` names who may do this. Returns
 * a ready-to-return response for everybody else.
 */
export async function projectAccess(req: NextRequest, projectId: string, allowed: ProjectPart[], refusal: string): Promise<ProjectAccess | NextResponse> {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const found = await db.project.findUnique({
    where: { id: projectId },
    include: { members: { where: { studentId: identity.userId }, select: { id: true } } },
  })
  if (!found) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const { members, ...project } = found
  const part: ProjectPart | null =
    identity.role === 'ADMIN' ? 'admin'
      : identity.role === 'SUPERVISOR' && project.supervisorId === identity.userId ? 'supervisor'
        : identity.role === 'STUDENT' && members.length > 0 ? 'member'
          : null
  if (!part || !allowed.includes(part)) return NextResponse.json({ error: refusal }, { status: 403 })
  return { identity, project, part }
}
