// One-time cleanup: removes the old generic university placeholder data
// from scripts/seed.ts (8 generic departments, demo-*/fac-*/stu-* users,
// p-* projects, their submissions/meetings/notifications/activities/calendar
// events/follows) now that scripts/rupp-demo/seed-db.ts has replaced it.
//
// Deliberately leaves Content (news/announcements), GalleryImage,
// Testimonial, Conversation, and Message alone — nothing in the new RUPP
// dataset replaces those, so wiping them would empty out unrelated site
// sections for no reason.

import { db } from '../../src/lib/db'

async function main() {
  const oldUserWhere = {
    OR: [
      { id: { startsWith: 'demo-' } },
      { id: { startsWith: 'fac-' } },
      { id: { startsWith: 'stu-' } },
    ],
  }

  const [subs, meetings, notifs, acts, cals, follows, projects, users, depts] = await Promise.all([
    db.submission.deleteMany({ where: { id: { startsWith: 'sub-' } } }),
    db.meeting.deleteMany({ where: { id: { startsWith: 'm-' } } }),
    db.notification.deleteMany({ where: { id: { startsWith: 'n-' } } }),
    db.activity.deleteMany({ where: { id: { startsWith: 'a-' } } }),
    db.calendarEvent.deleteMany({ where: { id: { startsWith: 'ce-' } } }),
    db.follow.deleteMany({ where: { id: { startsWith: 'foll-' } } }),
    db.project.deleteMany({ where: { id: { startsWith: 'p-' } } }),
    db.user.deleteMany({ where: oldUserWhere }),
    db.department.deleteMany({ where: { slug: { in: ['ite', 'iispp', 'ifl', 'fos', 'foe', 'fds', 'foed', 'fssh'] } } }),
  ])

  console.log('Removed old generic seed data:')
  console.log({
    submissions: subs.count, meetings: meetings.count, notifications: notifs.count,
    activities: acts.count, calendarEvents: cals.count, follows: follows.count,
    projects: projects.count, users: users.count, departments: depts.count,
  })
  console.log('Kept intact: Content, GalleryImage, Testimonial, Conversation, Message.')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
