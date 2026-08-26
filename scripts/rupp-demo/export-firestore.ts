// Dumps the RUPP FYP demo dataset (data.ts) as Firestore-shaped seed
// collections: { collectionName: { docId: { ...fields } } }. JSON strings
// used for SQLite (skills, teamMembers, participants, ...) are expanded
// into native arrays/objects, and Dates become ISO strings, matching how
// the data would actually be modeled in Firestore documents.
//
// Import with the Firebase Admin SDK, e.g.:
//   const seed = require('./firestore-seed.json')
//   for (const [collection, docs] of Object.entries(seed)) {
//     for (const [id, data] of Object.entries(docs)) {
//       await db.collection(collection).doc(id).set(data)
//     }
//   }

import { writeFileSync } from 'fs'
import { join } from 'path'
import * as demo from './data'

const j = (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v)
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v)

function toDocs<T extends { id: string }>(rows: T[], transform: (r: T) => any): Record<string, any> {
  const out: Record<string, any> = {}
  for (const r of rows) out[r.id] = transform(r)
  return out
}

const seed = {
  departments: toDocs(demo.departments, (d) => ({ ...d })),
  users: toDocs([...demo.admins, ...demo.supervisors, ...demo.students] as any[], (u: any) => ({
    email: u.email, name: u.name, avatar: u.avatar, role: u.role,
    departmentId: u.departmentId ?? null, supervisorId: u.supervisorId ?? null,
    title: u.title ?? null, bio: u.bio ?? null, coverImage: u.coverImage ?? null, location: u.location ?? null,
    github: u.github ?? null, linkedin: u.linkedin ?? null, portfolio: u.portfolio ?? null,
    skills: u.skills ? j(u.skills) : null, languages: u.languages ? j(u.languages) : null,
    studentCode: u.studentCode ?? null,
    // NOTE: plaintext demo password kept for reference only — real Firestore auth
    // should go through Firebase Auth, not a password field on the user document.
    demoPassword: u.password ?? null,
  })),
  projects: toDocs(demo.projects, (p) => ({
    ...p, deadline: iso(p.deadline), teamMembers: j(p.teamMembers), tags: j(p.tags),
  })),
  proposals: toDocs(demo.proposals, (p) => ({ ...p, submittedAt: iso(p.submittedAt) })),
  proposalReviews: toDocs(demo.proposalReviews, (r) => ({ ...r, createdAt: iso(r.createdAt) })),
  submissions: toDocs(demo.submissions, (s) => ({ ...s, submittedAt: iso(s.submittedAt), reviewedAt: iso(s.reviewedAt) })),
  meetings: toDocs(demo.meetings, (m) => ({
    ...m, date: iso(m.date), participants: j(m.participants), agenda: j(m.agenda),
    attachments: j(m.attachments), actionItems: j(m.actionItems),
  })),
  notifications: toDocs(demo.notifications, (n) => ({ ...n })),
  calendarEvents: toDocs(demo.calendarEvents, (c) => ({ ...c, start: iso(c.start), end: iso(c.end) })),
  activities: toDocs(demo.activities, (a) => ({ ...a, createdAt: iso(a.createdAt) })),
}

const outPath = join(__dirname, 'firestore-seed.json')
writeFileSync(outPath, JSON.stringify(seed, null, 2), 'utf-8')
const counts = Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, Object.keys(v).length]))
console.log(`Wrote ${outPath}`)
console.log(counts)
