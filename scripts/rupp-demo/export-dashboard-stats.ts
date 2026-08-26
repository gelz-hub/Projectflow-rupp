// Snapshots dashboard-relevant aggregates for the RUPP FYP demo dataset,
// computed the same way /api/analytics does. Run after seed-db.ts.

import { writeFileSync } from 'fs'
import { join } from 'path'
import { db } from '../../src/lib/db'

async function main() {
  const projectIds = { startsWith: 'PRJ' } as const
  const [students, supervisors, admins, projects, proposals, submissions, meetings, calendarEvents] = await Promise.all([
    db.user.count({ where: { role: 'STUDENT', id: { startsWith: 'STU' } } }),
    db.user.count({ where: { role: 'SUPERVISOR', id: { startsWith: 'SUP' } } }),
    db.user.count({ where: { role: 'ADMIN', id: { startsWith: 'ADM' } } }),
    db.project.findMany({ where: { id: projectIds } }),
    db.proposal.findMany({ where: { id: { startsWith: 'PROP' } } }),
    db.submission.findMany({ where: { id: { startsWith: 'SUB' } } }),
    db.meeting.count({ where: { id: { startsWith: 'MTG-' } } }),
    db.calendarEvent.findMany({ where: { id: { startsWith: 'CAL-DEF-' } } }),
  ])

  const statusDist = ['IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'OVERDUE'].map((s) => ({
    status: s, count: projects.filter((p) => p.status === s).length,
  }))
  const stageDist = ['DRAFT', 'SUBMITTED', 'SUPERVISOR_REVIEW', 'ADMIN_REVIEW', 'APPROVED', 'REJECTED'].map((s) => ({
    stage: s, count: proposals.filter((p) => p.stage === s).length,
  }))
  const submissionStatusDist = ['PENDING', 'APPROVED', 'CHANGES_REQUESTED'].map((s) => ({
    status: s, count: submissions.filter((s2) => s2.status === s).length,
  }))
  const avgProgress = Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)

  const snapshot = {
    generatedAt: new Date().toISOString(),
    users: { students, supervisors, admins, total: students + supervisors + admins },
    projects: { total: projects.length, avgProgress, statusDist },
    proposals: { total: proposals.length, stageDist },
    submissions: { total: submissions.length, statusDist: submissionStatusDist },
    meetings: { total: meetings },
    defensesScheduled: calendarEvents.length,
  }

  const outPath = join(__dirname, 'dashboard-stats-snapshot.json')
  writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf-8')
  console.log(`Wrote ${outPath}`)
  console.log(snapshot)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
