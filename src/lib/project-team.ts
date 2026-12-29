import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { teamSetupProblem, type Member, type TeamSetup } from '@/lib/scoring'

/* Server-side helpers for the students on a project. */

/** Neon is a network hop away, so allow more than Prisma's 5 second default. */
export const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 }

const MAX_TEAMMATES = 10

export type ResolvedTeam = { students: Member[]; teamType: TeamSetup['teamType']; scoringMode: TeamSetup['scoringMode'] }

/**
 * Checks a team choice against the database. Returns the team, or an error message.
 * A removed student can stay on the project they were on (`projectId`), but not join one.
 */
export async function resolveTeam(setup: Partial<TeamSetup> | null | undefined, projectId?: string): Promise<ResolvedTeam | { error: string }> {
  const problem = teamSetupProblem(setup)
  if (problem) return { error: problem }
  const { teamType, memberIds, scoringMode } = setup as TeamSetup
  const ids = [...new Set(memberIds)]
  const found = await db.user.findMany({
    where: { id: { in: ids }, role: 'STUDENT' },
    select: { id: true, name: true, avatar: true, removedAt: true, projectMemberships: { where: { projectId: projectId ?? '' }, select: { id: true } } },
  })
  if (found.length !== ids.length) return { error: 'Every member must be a student with an account' }
  const gone = found.find((s) => s.removedAt && s.projectMemberships.length === 0)
  if (gone) return { error: `${gone.name} no longer has an account` }
  const byId = new Map(found.map(({ id, name, avatar }) => [id, { id, name, avatar }]))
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

/** Checks the teammates a student suggests. Returns their ids, or an error message. */
export async function checkTeammates(value: unknown, studentId: string): Promise<string[] | { error: string }> {
  if (!Array.isArray(value) || value.some((id) => typeof id !== 'string')) return { error: 'Choose the teammates from the list' }
  const ids = [...new Set(value as string[])].filter((id) => id !== studentId)
  if (ids.length > MAX_TEAMMATES) return { error: `Suggest at most ${MAX_TEAMMATES} teammates` }
  const found = await db.user.count({ where: { id: { in: ids }, role: 'STUDENT', removedAt: null } })
  return found === ids.length ? ids : { error: 'Every teammate must be a student with an account' }
}

export async function getMembers(projectId: string): Promise<Member[]> {
  const rows = await db.projectMember.findMany({
    where: { projectId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { student: { select: { id: true, name: true, avatar: true } } },
  })
  return rows.map((r) => r.student)
}
