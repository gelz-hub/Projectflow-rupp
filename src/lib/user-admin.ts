import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { meetingPeople } from '@/lib/meeting-people'
import { storedStagesFor } from '@/lib/proposal-workflow'
import { parseJson } from '@/lib/utils'

/* Server-side helpers for the admin's "Edit user" and "Remove user". */

type Tx = Prisma.TransactionClient

/** A refusal that the admin should read. */
export class UserAdminError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

/**
 * Locks the admins, so two admins who remove each other at the same moment
 * can't leave ProjectFlow without one: the second is no longer an admin here.
 */
export async function lockAdmins(tx: Tx, actorId: string) {
  const admins = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "User" WHERE "role" = 'ADMIN' AND "removedAt" IS NULL ORDER BY "id" FOR UPDATE`
  if (!admins.some((a) => a.id === actorId)) throw new UserAdminError(403, 'You are no longer an admin')
}

const FINISHED_STAGES = ['APPROVED', 'REJECTED'].flatMap(storedStagesFor)

/** What still needs this person as its supervisor. */
const openWork = (id: string) => ({
  students: { supervisorId: id },
  projects: { supervisorId: id, status: { not: 'COMPLETED' } },
  proposals: { supervisorId: id, stage: { notIn: FINISHED_STAGES } },
  submissions: { supervisorId: id, status: 'PENDING' },
})

export interface OpenWork { students: number; projects: number; proposals: number }

export async function countOpenWork(client: Tx | typeof db, id: string): Promise<OpenWork> {
  const where = openWork(id)
  const [students, projects, proposals] = await Promise.all([
    client.user.count({ where: where.students }),
    client.project.count({ where: where.projects }),
    client.proposal.count({ where: where.proposals }),
  ])
  return { students, projects, proposals }
}

/** Gives the students and unfinished work to another supervisor. Finished work keeps its supervisor. */
export async function handOver(tx: Tx, fromId: string, to: { id: string; name: string; avatar: string | null }) {
  const where = openWork(fromId)
  await tx.user.updateMany({ where: where.students, data: { supervisorId: to.id } })
  await tx.project.updateMany({ where: where.projects, data: { supervisorId: to.id, supervisorName: to.name, supervisorAvatar: to.avatar } })
  await tx.proposal.updateMany({ where: where.proposals, data: { supervisorId: to.id } })
  await tx.submission.updateMany({ where: where.submissions, data: { supervisorId: to.id } })
}

/** Why this person's role can't change, or null. Their work would no longer fit the new role. */
export async function roleChangeProblem(tx: Tx, user: { id: string; role: string }): Promise<string | null> {
  if (user.role === 'STUDENT') {
    const [projects, proposals, reports] = await Promise.all([
      tx.projectMember.count({ where: { studentId: user.id } }),
      tx.proposal.count({ where: { studentId: user.id } }),
      tx.submission.count({ where: { studentId: user.id } }),
    ])
    return projects + proposals + reports > 0 ? 'This student already has projects, proposals or reports, so the role cannot change' : null
  }
  const [students, projects, proposals] = await Promise.all([
    tx.user.count({ where: { supervisorId: user.id } }),
    tx.project.count({ where: { supervisorId: user.id } }),
    tx.proposal.count({ where: { supervisorId: user.id } }),
  ])
  return students + projects + proposals > 0 ? 'This person already supervises students, projects or proposals, so the role cannot change' : null
}

/** Many rows keep a copy of a person's name. Corrects the copies after the name changed. */
export async function renameCopies(tx: Tx, id: string, name: string) {
  await tx.project.updateMany({ where: { supervisorId: id }, data: { supervisorName: name } })
  await tx.proposal.updateMany({ where: { studentId: id }, data: { studentName: name } })
  await tx.proposalReview.updateMany({ where: { reviewerId: id }, data: { reviewerName: name } })
  await tx.submission.updateMany({ where: { studentId: id }, data: { studentName: name } })
  await tx.projectScore.updateMany({ where: { scoredById: id }, data: { scoredByName: name } })
  await tx.projectFile.updateMany({ where: { addedById: id }, data: { addedByName: name } })
  await tx.message.updateMany({ where: { senderId: id }, data: { senderName: name } })

  const [projects, meetings, conversations] = await Promise.all([
    tx.project.findMany({
      where: { members: { some: { studentId: id } } },
      select: { id: true, members: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], select: { student: { select: { name: true, avatar: true } } } } },
    }),
    tx.meeting.findMany({ where: { participants: { contains: id } }, select: { id: true, participants: true } }),
    tx.conversation.findMany({ where: { participants: { contains: id } }, select: { id: true, participants: true } }),
  ])
  const renamed = <T extends { id?: string }>(people: T[]) => JSON.stringify(people.map((p) => (p?.id === id ? { ...p, name } : p)))
  for (const p of projects) {
    await tx.project.update({ where: { id: p.id }, data: { teamMembers: JSON.stringify(p.members.map((m) => ({ name: m.student.name, avatar: m.student.avatar ?? '' }))) } })
  }
  for (const m of meetings) await tx.meeting.update({ where: { id: m.id }, data: { participants: renamed(meetingPeople(m.participants)) } })
  for (const c of conversations) {
    const people = parseJson<{ id?: string }[]>(c.participants, [])
    if (Array.isArray(people) && people.length > 0) await tx.conversation.update({ where: { id: c.id }, data: { participants: renamed(people) } })
  }
}
