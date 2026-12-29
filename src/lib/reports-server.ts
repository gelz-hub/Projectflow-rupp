import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import type { ServerIdentity } from '@/lib/auth-server'
import { campusDay } from '@/lib/dates'
import { REPORT_TYPES, dueDates, isReportEvery, reportState, type ProjectReports, type ReportItem } from '@/lib/reports'

/**
 * Progress reports by project and student. A student gets their own reports
 * only, a supervisor those of the projects they supervise, an admin any project.
 */
export async function loadReports({ userId, role }: ServerIdentity, where: Prisma.ProjectWhereInput = {}, now = new Date()): Promise<ProjectReports[]> {
  const student = role === 'STUDENT'
  const projects = await db.project.findMany({
    where: {
      AND: [
        { archived: false },
        where,
        student ? { members: { some: { studentId: userId } } } : role === 'SUPERVISOR' ? { supervisorId: userId } : {},
      ],
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, title: true, status: true, supervisorName: true, reportEvery: true, reportDueAt: true,
      members: {
        where: student ? { studentId: userId } : {},
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { createdAt: true, student: { select: { id: true, name: true, avatar: true, removedAt: true } } },
      },
    },
  })
  const rows = await db.submission.findMany({
    where: {
      projectId: { in: projects.map((p) => p.id) },
      type: { in: REPORT_TYPES },
      ...(student ? { studentId: userId } : { status: { not: 'DRAFT' } }),
    },
    orderBy: { submittedAt: 'asc' },
  })

  return projects.map((p) => {
    const finished = p.status === 'COMPLETED'
    const ofProject = rows.filter((r) => r.projectId === p.id)
    const people = p.members.map(({ createdAt, student: { removedAt, ...person } }) => ({ ...person, joinedAt: removedAt ? null : (createdAt as Date | null) }))
    // Nobody waits for a report from a removed student (joinedAt is null).
    // Somebody who left the team still has reports the supervisor may want to read.
    for (const r of ofProject) {
      if (!people.some((s) => s.id === r.studentId)) people.push({ id: r.studentId, name: r.studentName, avatar: r.studentAvatar, joinedAt: null })
    }
    const dates = p.reportDueAt && isReportEvery(p.reportEvery) ? dueDates(p.reportDueAt, p.reportEvery, now) : null
    return {
      id: p.id,
      title: p.title,
      supervisorName: p.supervisorName,
      finished,
      reportEvery: isReportEvery(p.reportEvery) ? p.reportEvery : null,
      dueAt: (dates?.next ?? dates?.previous)?.toISOString() ?? null,
      students: people.map(({ joinedAt, ...person }) => {
        const own = ofProject.filter((r) => r.studentId === person.id)
        const sent = own.filter((r) => r.status !== 'DRAFT')
        const draft = own.find((r) => r.status === 'DRAFT')
        return {
          student: person,
          state: joinedAt
            ? reportState({ ...p, finished }, { sentFor: sent.flatMap((r) => (r.dueAt ? [r.dueAt] : [])), joinedAt }, now)
            : { kind: 'closed' as const },
          draft: draft
            ? { finished: draft.finished, next: draft.next, blockers: draft.blockers, fileUrl: draft.fileUrl, fileName: draft.fileName }
            : null,
          reports: sent
            .map((r, i): ReportItem => ({
              id: r.id,
              number: i + 1,
              status: r.status,
              finished: r.finished,
              next: r.next,
              blockers: r.blockers,
              fileUrl: r.fileUrl,
              fileName: r.fileName,
              dueAt: r.dueAt?.toISOString() ?? null,
              submittedAt: r.submittedAt.toISOString(),
              late: !!r.dueAt && campusDay(r.submittedAt) > campusDay(r.dueAt),
              feedback: r.feedback,
            }))
            .reverse(),
        }
      }),
    }
  })
}
