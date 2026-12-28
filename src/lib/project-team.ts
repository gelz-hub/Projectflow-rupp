import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { teamSetupProblem, type Member, type TeamSetup } from '@/lib/scoring'

/* Server-side helpers for the students on a project. */

/** Neon is a network hop away, so allow more than Prisma's 5 second default. */
export const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 }

export type ResolvedTeam = { students: Member[]; teamType: TeamSetup['teamType']; scoringMode: TeamSetup['scoringMode'] }

/** Checks a team choice against the database. Returns the team, or an error message. */
export async function resolveTeam(setup: Partial<TeamSetup> | null | undefined): Promise<ResolvedTeam | { error: string }> {
  const problem = teamSetupProblem(setup)
  if (problem) return { error: problem }
  const { teamType, memberIds, scoringMode } = setup as TeamSetup
  const ids = [...new Set(memberIds)]
  const found = await db.user.findMany({
    where: { id: { in: ids }, role: 'STUDENT' },
    select: { id: true, name: true, avatar: true },
  })
  if (found.length !== ids.length) return { error: 'Every member must be a student with an account' }
  const byId = new Map(found.map((s) => [s.id, s]))
  return {
    students: ids.map((id) => byId.get(id)!),
    teamType,
    scoringMode: teamType === 'TEAM' ? scoringMode : 'INDIVIDUAL',
  }
}

/** The Project columns that describe a team, including the display copy of its members. */
export function teamColumns(team: ResolvedTeam) {
  return {
    teamType: team.teamType,
    scoringMode: team.scoringMode,
    teamMembers: JSON.stringify(team.students.map((s) => ({ name: s.name, avatar: s.avatar ?? '' }))),
  }
}

/** Replaces the students on a project. Call inside a transaction. */
export async function replaceTeam(tx: Prisma.TransactionClient, projectId: string, team: ResolvedTeam) {
  const ids = team.students.map((s) => s.id)
  await tx.projectMember.deleteMany({ where: { projectId, studentId: { notIn: ids } } })
  await tx.projectMember.createMany({ data: ids.map((studentId) => ({ projectId, studentId })), skipDuplicates: true })
  return tx.project.update({ where: { id: projectId }, data: teamColumns(team) })
}

export async function getMembers(projectId: string): Promise<Member[]> {
  const rows = await db.projectMember.findMany({
    where: { projectId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { student: { select: { id: true, name: true, avatar: true } } },
  })
  return rows.map((r) => r.student)
}
