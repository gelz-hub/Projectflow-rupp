import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { replaceTeam, resolveTeam, TX_OPTIONS } from '@/lib/project-team'
import type { TeamSetup } from '@/lib/scoring'

/* PUT /api/projects/[id]/team — solo or team, who is in it, and how it is scored. */

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['SUPERVISOR'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const project = await db.project.findUnique({ where: { id }, select: { supervisorId: true } })
  if (!project) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (project.supervisorId !== identity.userId) {
    return NextResponse.json({ error: "Only this project's supervisor can change the team" }, { status: 403 })
  }

  const team = await resolveTeam((await req.json().catch(() => null)) as Partial<TeamSetup> | null, id)
  if ('error' in team) return NextResponse.json({ error: team.error }, { status: 400 })

  const item = await db.$transaction((tx) => replaceTeam(tx, id, team), TX_OPTIONS)
  return NextResponse.json({ item })
}
