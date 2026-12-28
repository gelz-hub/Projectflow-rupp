// Seeds the RUPP FYP demo dataset (scripts/rupp-demo/data.ts) into the live
// Prisma/SQLite database. Additive: only rows belonging to this dataset are
// cleared first (by their namespaced ids), so it can run alongside the
// generic scripts/seed.ts data without colliding.

import { db } from '../../src/lib/db'
import { hashPassword } from '../../src/lib/password'
import { linkProjectMembers } from '../link-project-members'
import * as demo from './data'

async function main() {
  console.log('Seeding RUPP FYP demo dataset...')

  // Clear prior runs of this dataset only.
  await db.proposalReview.deleteMany({ where: { id: { startsWith: 'PR' } } })
  await db.proposal.deleteMany({ where: { id: { startsWith: 'PROP' } } })
  await db.submission.deleteMany({ where: { id: { startsWith: 'SUB' } } })
  await db.activity.deleteMany({ where: { id: { startsWith: 'ACT' } } })
  await db.notification.deleteMany({ where: { id: { startsWith: 'NOTIF' } } })
  await db.calendarEvent.deleteMany({ where: { id: { startsWith: 'CAL-' } } })
  await db.meeting.deleteMany({ where: { id: { startsWith: 'MTG-' } } })
  await db.project.deleteMany({ where: { id: { startsWith: 'PRJ' } } })
  await db.user.deleteMany({ where: { OR: [{ id: { startsWith: 'ADM' } }, { id: { startsWith: 'SUP' } }, { id: { startsWith: 'STU' } }] } })
  await db.department.deleteMany({ where: { id: { in: demo.departments.map((d) => d.id) } } })

  for (const d of demo.departments) {
    await db.department.create({ data: d as any })
  }

  for (const a of [...demo.admins, ...demo.supervisors, ...demo.students]) {
    const { password, studentCode, departmentName, ...rest } = a as any
    await db.user.create({ data: { ...rest, password: password ? hashPassword(password) : null } })
  }

  for (const p of demo.projects) await db.project.create({ data: p as any })
  await linkProjectMembers(demo.projects)
  for (const p of demo.proposals) await db.proposal.create({ data: p as any })
  for (const r of demo.proposalReviews) await db.proposalReview.create({ data: r as any })
  for (const s of demo.submissions) await db.submission.create({ data: s as any })
  for (const m of demo.meetings) await db.meeting.create({ data: m as any })
  for (const n of demo.notifications) await db.notification.create({ data: n as any })
  for (const c of demo.calendarEvents) await db.calendarEvent.create({ data: c as any })
  for (const a of demo.activities) await db.activity.create({ data: a as any })

  console.log(`Seeded: ${demo.departments.length} departments, ${demo.admins.length + demo.supervisors.length + demo.students.length} users, ${demo.projects.length} projects, ${demo.proposals.length} proposals (${demo.proposalReviews.length} reviews), ${demo.submissions.length} submissions, ${demo.meetings.length} meetings, ${demo.notifications.length} notifications, ${demo.calendarEvents.length} calendar events, ${demo.activities.length} activities.`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
