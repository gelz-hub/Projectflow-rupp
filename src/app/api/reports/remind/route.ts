import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { campusDay, campusDayLabel } from '@/lib/dates'
import { loadReports } from '@/lib/reports-server'
import { queueTelegram } from '@/lib/telegram'

/* POST /api/reports/remind — the supervisor reminds every student whose report is late, once a day at most. */

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['SUPERVISOR'])
  if (!isServerIdentity(identity)) return identity

  const now = new Date()
  const [projects, supervisor] = await Promise.all([
    loadReports(identity, {}, now),
    db.user.findUnique({ where: { id: identity.userId } }),
  ])
  const data = projects.flatMap((p) =>
    p.students.flatMap(({ student, state }) =>
      state.kind === 'open' && state.late && state.dueAt
        ? [{
            // A fixed id, so the database refuses a second reminder on the same day.
            id: `report-nudge:${p.id}:${student.id}:${campusDay(now)}`,
            recipientId: student.id,
            actorId: identity.userId,
            actorName: supervisor?.name ?? 'Your supervisor',
            actorAvatar: supervisor?.avatar ?? null,
            message: `is waiting for your progress report for "${p.title}". It was due on ${campusDayLabel(new Date(state.dueAt))}.`,
            type: 'DEADLINE',
            priority: 'IMPORTANT',
            link: '/reports',
          }]
        : []
    )
  )
  const { count } = data.length ? await db.notification.createMany({ data, skipDuplicates: true }) : { count: 0 }
  if (count > 0) queueTelegram(data.map((d) => d.recipientId))
  return NextResponse.json({ reminded: count, late: data.length })
}
