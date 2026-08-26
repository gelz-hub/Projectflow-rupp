// Single source of truth for the RUPP ProjectFlow demo dataset.
// Consumed by seed-db.ts (Prisma/SQLite), export-sql.ts (raw SQL dump),
// and export-firestore.ts (Firestore collection JSON) so all three outputs
// stay in sync with exactly one generation pass.

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`
const avatar = (seed: string) =>
  `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed)}&radius=50`
const cover = (q: string) => img(q, 1600, 900)
const day = 86400000
const now = Date.now()

// ── Departments ──────────────────────────────────────────────────────────
export const departments = [
  {
    id: 'ite-fyp', slug: 'ite-fyp', name: 'IT Engineering',
    coverImage: cover('1517694712202-14dd9538aa97'),
    description: 'Department of IT Engineering — software engineering, networks, AI, and cybersecurity.',
    mission: 'To cultivate highly-qualified IT engineers who drive innovation and digital transformation in Cambodia.',
    headId: 'SUP001', studentCount: 0, projectCount: 0, publicationCount: 58,
  },
  {
    id: 'cs-fyp', slug: 'cs-fyp', name: 'Computer Science',
    coverImage: cover('1581091226825-a6a2a5aee158'),
    description: 'Department of Computer Science — algorithms, data science, machine learning, and systems research.',
    mission: 'To produce computer scientists equipped to solve real-world problems through rigorous computational thinking.',
    headId: 'SUP002', studentCount: 0, projectCount: 0, publicationCount: 47,
  },
  {
    id: 'se-fyp', slug: 'se-fyp', name: 'Software Engineering',
    coverImage: cover('1519389950473-47ba0277781c'),
    description: 'Department of Software Engineering — software architecture, quality assurance, and large-scale system design.',
    mission: 'To train software engineers who build reliable, maintainable, and scalable systems.',
    headId: 'SUP003', studentCount: 0, projectCount: 0, publicationCount: 39,
  },
]
const deptSlugByName: Record<string, string> = {
  'IT Engineering': 'ite-fyp',
  'Computer Science': 'cs-fyp',
  'Software Engineering': 'se-fyp',
}

// ── Admins ───────────────────────────────────────────────────────────────
export const admins = [
  { id: 'ADM001', name: 'System Administrator', email: 'admin@projectflow.edu', title: 'Super Admin', password: 'admin123' },
  { id: 'ADM002', name: 'Faculty Administrator', email: 'faculty@projectflow.edu', title: 'Admin', password: 'faculty123' },
].map((a) => ({
  ...a,
  role: 'ADMIN',
  avatar: avatar(a.name),
  bio: `${a.title} for RUPP ProjectFlow — manages accounts, department records, proposal approvals, and platform-wide settings.`,
  coverImage: cover('1454165804606-c3d57bc86b40'),
  departmentId: 'ite-fyp',
  location: 'Phnom Penh, Cambodia',
  skills: JSON.stringify(['Administration', 'User Management', 'Policy', 'IT Operations']),
  languages: JSON.stringify(['Khmer', 'English']),
}))

// ── Supervisors ──────────────────────────────────────────────────────────
const supervisorRoster: [string, string, string, string][] = [
  ['SUP001', 'Dr. Sok Dara', 'sok.dara@rupp.edu.kh', 'IT Engineering'],
  ['SUP002', 'Dr. Lim Sopheak', 'lim.sopheak@rupp.edu.kh', 'Computer Science'],
  ['SUP003', 'Dr. Heng Visal', 'heng.visal@rupp.edu.kh', 'Software Engineering'],
  ['SUP004', 'Dr. Chhorn Vanna', 'chhorn.vanna@rupp.edu.kh', 'IT Engineering'],
  ['SUP005', 'Dr. Nguon Rithy', 'nguon.rithy@rupp.edu.kh', 'Computer Science'],
  ['SUP006', 'Dr. Keo Phearum', 'keo.phearum@rupp.edu.kh', 'Software Engineering'],
  ['SUP007', 'Dr. Chan Makara', 'chan.makara@rupp.edu.kh', 'IT Engineering'],
  ['SUP008', 'Dr. Yim Sothy', 'yim.sothy@rupp.edu.kh', 'Computer Science'],
  ['SUP009', 'Dr. Touch Vichea', 'touch.vichea@rupp.edu.kh', 'Software Engineering'],
  ['SUP010', 'Dr. Roth Piseth', 'roth.piseth@rupp.edu.kh', 'IT Engineering'],
]
const specialties = ['distributed systems', 'machine learning', 'human-computer interaction', 'cybersecurity', 'databases and data engineering', 'computer vision', 'cloud computing', 'natural language processing', 'software architecture', 'IoT and embedded systems']
export const supervisors = supervisorRoster.map(([id, name, email, deptName], i) => ({
  id, name, email,
  role: 'SUPERVISOR',
  avatar: avatar(name),
  title: i % 3 === 0 ? 'Associate Professor' : i % 3 === 1 ? 'Assistant Professor' : 'Senior Lecturer',
  bio: `Faculty supervisor in the Department of ${deptName} at RUPP, specializing in ${specialties[i]}. Currently supervising 3 final year projects.`,
  coverImage: cover('1517245386807-bb43f82c33c4'),
  departmentId: deptSlugByName[deptName],
  location: 'Phnom Penh, Cambodia',
  github: 'https://github.com', linkedin: 'https://linkedin.com', portfolio: 'https://example.com',
  skills: JSON.stringify(['Research', 'Mentoring', specialties[i], 'Academic Writing']),
  languages: JSON.stringify(['Khmer', 'English']),
  password: `supervisor${id.slice(3)}`,
  departmentName: deptName,
}))
const supById = Object.fromEntries(supervisors.map((s) => [s.id, s]))

// ── Students ─────────────────────────────────────────────────────────────
const studentRoster: [string, string, string, string][] = [
  ['STU001', 'ITE24001', 'Kim Boreaksatya', 'SUP001'], ['STU002', 'ITE24002', 'Chan Vireak', 'SUP001'], ['STU003', 'ITE24003', 'Sok Ratanak', 'SUP001'],
  ['STU004', 'ITE24004', 'Lim Dara', 'SUP002'], ['STU005', 'ITE24005', 'Heng Piseth', 'SUP002'], ['STU006', 'ITE24006', 'Keo Sothea', 'SUP002'],
  ['STU007', 'ITE24007', 'Touch Vannak', 'SUP003'], ['STU008', 'ITE24008', 'Roth Sophea', 'SUP003'], ['STU009', 'ITE24009', 'Yim Makara', 'SUP003'],
  ['STU010', 'ITE24010', 'Nguon Chenda', 'SUP004'], ['STU011', 'ITE24011', 'Chea Visal', 'SUP004'], ['STU012', 'ITE24012', 'Prak Rithy', 'SUP004'],
  ['STU013', 'ITE24013', 'Pen Sovan', 'SUP005'], ['STU014', 'ITE24014', 'Sin Davy', 'SUP005'], ['STU015', 'ITE24015', 'Kong Pisal', 'SUP005'],
  ['STU016', 'ITE24016', 'Lay Sopheak', 'SUP006'], ['STU017', 'ITE24017', 'Mao Vuthy', 'SUP006'], ['STU018', 'ITE24018', 'Khim Ratha', 'SUP006'],
  ['STU019', 'ITE24019', 'Oeun Dara', 'SUP007'], ['STU020', 'ITE24020', 'Long Pisey', 'SUP007'], ['STU021', 'ITE24021', 'Samnang Vichea', 'SUP007'],
  ['STU022', 'ITE24022', 'Seng Borey', 'SUP008'], ['STU023', 'ITE24023', 'Phan Chansok', 'SUP008'], ['STU024', 'ITE24024', 'Im Sokunthea', 'SUP008'],
  ['STU025', 'ITE24025', 'Nhem Phearom', 'SUP009'], ['STU026', 'ITE24026', 'Try Vanna', 'SUP009'], ['STU027', 'ITE24027', 'Srun Makara', 'SUP009'],
  ['STU028', 'ITE24028', 'Kim Sopheak', 'SUP010'], ['STU029', 'ITE24029', 'Chhim Piseth', 'SUP010'], ['STU030', 'ITE24030', 'Meas Rithy', 'SUP010'],
]
const skillPools = [
  ['React', 'Node.js', 'MongoDB'], ['Python', 'TensorFlow', 'Pandas'], ['Java', 'Spring Boot', 'MySQL'],
  ['Flutter', 'Firebase', 'Dart'], ['Vue.js', 'Express', 'PostgreSQL'], ['C#', '.NET', 'SQL Server'],
]
export const students = studentRoster.map(([id, code, name, supId], i) => {
  const sup = supById[supId]
  return {
    id, name, email: `${code.toLowerCase()}@rupp.edu.kh`,
    role: 'STUDENT',
    avatar: avatar(name),
    title: 'Year 4',
    bio: `Student ID: ${code}. Final year IT Engineering student supervised by ${sup.name}, working on a capstone project in the ${sup.departmentName} track.`,
    coverImage: cover(['1522202176988-66273c2fd55f', '1517245386807-bb43f82c33c4', '1497486751825-1233686d5d80'][i % 3]),
    departmentId: sup.departmentId,
    supervisorId: supId,
    location: 'Phnom Penh, Cambodia',
    github: 'https://github.com', linkedin: 'https://linkedin.com', portfolio: 'https://example.com',
    skills: JSON.stringify(skillPools[i % skillPools.length].map((s, k) => ({ name: s, level: 65 + ((i + k * 5) % 30) }))),
    languages: JSON.stringify(['Khmer', 'English', skillPools[i % skillPools.length][0]]),
    password: `student${code.slice(3)}`,
    studentCode: code,
  }
})
const stuById = Object.fromEntries(students.map((s) => [s.id, s]))

// counts for department rollups
departments.forEach((d) => {
  d.studentCount = students.filter((s) => s.departmentId === d.id).length
})

// ── Projects ─────────────────────────────────────────────────────────────
const projectRoster: [string, string, string][] = [
  ['PRJ001', 'ProjectFlow – Final Year Project Management System', 'STU001'],
  ['PRJ002', 'Student Attendance System', 'STU002'],
  ['PRJ003', 'Library Management System', 'STU003'],
  ['PRJ004', 'Smart Parking System', 'STU004'],
  ['PRJ005', 'E-Learning Platform', 'STU005'],
  ['PRJ006', 'Hospital Management System', 'STU006'],
  ['PRJ007', 'Tourism Information Portal', 'STU007'],
  ['PRJ008', 'Inventory Tracking System', 'STU008'],
  ['PRJ009', 'Online Food Ordering System', 'STU009'],
  ['PRJ010', 'Vehicle Rental System', 'STU010'],
  ['PRJ011', 'Hotel Reservation System', 'STU011'],
  ['PRJ012', 'School Management System', 'STU012'],
  ['PRJ013', 'Employee Management System', 'STU013'],
  ['PRJ014', 'AI Chatbot for Student Services', 'STU014'],
  ['PRJ015', 'Campus Event Management System', 'STU015'],
  ['PRJ016', 'Blood Donation Management System', 'STU016'],
  ['PRJ017', 'E-Commerce Platform', 'STU017'],
  ['PRJ018', 'Smart Agriculture Monitoring System', 'STU018'],
  ['PRJ019', 'Complaint Management System', 'STU019'],
  ['PRJ020', 'Digital Document Archive', 'STU020'],
  ['PRJ021', 'Research Publication Portal', 'STU021'],
  ['PRJ022', 'Clinic Appointment System', 'STU022'],
  ['PRJ023', 'Online Examination System', 'STU023'],
  ['PRJ024', 'Bus Tracking System', 'STU024'],
  ['PRJ025', 'Dormitory Management System', 'STU025'],
  ['PRJ026', 'Asset Tracking System', 'STU026'],
  ['PRJ027', 'Scholarship Management System', 'STU027'],
  ['PRJ028', 'Internship Management Platform', 'STU028'],
  ['PRJ029', 'Smart Classroom System', 'STU029'],
  ['PRJ030', 'Alumni Management System', 'STU030'],
]
const projectCovers = ['1518770660439-4636190af475', '1518709268805-4e9042af2176', '1531297484001-80022131f5a1', '1451187580459-43490279c0fa', '1581091226825-a6a2a5aee158', '1517245386807-bb43f82c33c4', '1485827404703-89b55fcc595e', '1551288049-bebda4e38f71', '1576091160550-2173dba999ef', '1498050108023-c5249f4df085']

function describe(title: string): { desc: string; tags: string[] } {
  const t = title.toLowerCase()
  if (t.includes('ai') || t.includes('chatbot')) return { desc: `An AI-driven system that uses natural language processing to automate and improve the "${title}" workflow for RUPP.`, tags: ['AI', 'NLP', 'chatbot'] }
  if (t.includes('tracking') || t.includes('smart') || t.includes('parking') || t.includes('agriculture') || t.includes('bus')) return { desc: `An IoT-enabled system providing real-time tracking and monitoring for ${title.toLowerCase()}.`, tags: ['IoT', 'real-time', 'monitoring'] }
  if (t.includes('e-commerce') || t.includes('ordering') || t.includes('rental') || t.includes('reservation')) return { desc: `A full-stack web platform enabling online transactions and booking management for ${title.toLowerCase()}.`, tags: ['web', 'e-commerce', 'full-stack'] }
  if (t.includes('learning') || t.includes('examination') || t.includes('classroom') || t.includes('publication')) return { desc: `A digital platform supporting teaching, learning, and academic workflows through ${title.toLowerCase()}.`, tags: ['education', 'web', 'academic'] }
  return { desc: `A web-based management system that digitizes and streamlines the ${title.toLowerCase()} for RUPP staff and students.`, tags: ['management-system', 'CRUD', 'web'] }
}

const statusCycle = ['IN_PROGRESS', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'OVERDUE']
export const projects = projectRoster.map(([id, title, stuId], i) => {
  const student = stuById[stuId]
  const sup = supById[student.supervisorId as string]
  const { desc, tags } = describe(title)
  let status = statusCycle[i % 5]
  let progress: number, deadline: Date
  // PRJ001 (this very app) is the flagship demo — nearly finished and in final review.
  if (id === 'PRJ001') { status = 'UNDER_REVIEW'; progress = 96; deadline = new Date(now + 10 * day) }
  else if (status === 'COMPLETED') { progress = 100; deadline = new Date(now - (10 + i) * day) }
  else if (status === 'OVERDUE') { progress = 35 + (i % 30); deadline = new Date(now - (5 + (i % 10)) * day) }
  else if (status === 'UNDER_REVIEW') { progress = 85 + (i % 10); deadline = new Date(now + (3 + (i % 10)) * day) }
  else { progress = 20 + ((i * 7) % 60); deadline = new Date(now + (15 + i * 3) * day) }

  return {
    id, title, description: desc,
    coverImage: cover(projectCovers[i % projectCovers.length]),
    status, progress, deadline,
    supervisorId: sup.id, supervisorName: sup.name, supervisorAvatar: sup.avatar,
    departmentId: sup.departmentId,
    teamMembers: JSON.stringify([{ name: student.name, avatar: student.avatar }]),
    tags: JSON.stringify(tags),
    featured: i < 6,
    archived: false,
  }
})
const prjById = Object.fromEntries(projects.map((p) => [p.id, p]))

departments.forEach((d) => {
  d.projectCount = projects.filter((p) => p.departmentId === d.id).length
})

// ── Proposals + ProposalReviews ─────────────────────────────────────────
export const proposals: any[] = []
export const proposalReviews: any[] = []
const changeRequestComments = [
  'Please clarify the evaluation metrics and add a comparison table against existing systems.',
  'The literature review needs at least 3 more recent (2023+) references.',
  'System architecture diagram is missing — please add before resubmission.',
  'Scope is too broad for one semester; narrow down to the core modules.',
]
const approveComments = [
  'Well-structured proposal with a clear problem statement. Approved.',
  'Good methodology and realistic timeline. Approved to proceed.',
  'Objectives and scope are appropriate for a final year project. Approved.',
  'Strong motivation and feasible technical approach. Approved.',
]

projectRoster.forEach(([prjId, title, stuId], i) => {
  const student = stuById[stuId]
  const project = prjById[prjId]
  const submittedAt = new Date(now - (120 - i * 2) * day)
  // Distribution: most proposals are fully approved (projects already underway);
  // a couple are still mid-pipeline to show a live review queue; one was rejected once then resubmitted.
  let stage: string
  if (prjId === 'PRJ002') stage = 'SUPERVISOR_REVIEW'
  else if (prjId === 'PRJ005') stage = 'ADMIN_REVIEW'
  else if (prjId === 'PRJ009') stage = 'SUBMITTED'
  else stage = 'APPROVED'

  const adminReviewerId = i % 2 === 0 ? 'ADM001' : 'ADM002'
  const proposal = {
    id: `PROP${prjId.slice(3)}`,
    studentId: stuId, studentName: student.name, studentAvatar: student.avatar,
    title: `${title} — Project Proposal`,
    abstract: `This proposal outlines the design and development of "${title}", a final year capstone project supervised by ${project.supervisorName}. ${describe(title).desc} The system will be built using a modern web stack, evaluated against usability and performance criteria, and delivered incrementally over the semester.`,
    projectId: prjId, departmentId: project.departmentId, supervisorId: project.supervisorId,
    adminReviewerId: stage === 'SUBMITTED' || stage === 'SUPERVISOR_REVIEW' ? null : adminReviewerId,
    fileUrl: `/uploads/proposals/${prjId.toLowerCase()}-proposal.pdf`,
    fileName: `${prjId}_Proposal.pdf`,
    stage, submittedAt,
  }
  proposals.push(proposal)

  // Review history, built up to whatever stage was reached.
  let reviewDate = submittedAt
  proposalReviews.push({ id: `PR${prjId.slice(3)}-1`, proposalId: proposal.id, stage: 'SUBMITTED', action: 'SUBMIT', reviewerId: stuId, reviewerName: student.name, comment: 'Initial proposal submission.', createdAt: reviewDate })

  if (stage === 'REJECTED_ONCE' as any) { /* unreachable, kept for clarity of state machine */ }

  if (['ADMIN_REVIEW', 'APPROVED'].includes(stage) || stage === 'SUPERVISOR_REVIEW') {
    if (stage !== 'SUPERVISOR_REVIEW') {
      reviewDate = new Date(reviewDate.getTime() + 3 * day)
      proposalReviews.push({ id: `PR${prjId.slice(3)}-2`, proposalId: proposal.id, stage: 'ADMIN_REVIEW', action: 'SUPERVISOR_APPROVE', reviewerId: project.supervisorId, reviewerName: project.supervisorName, comment: approveComments[i % approveComments.length], createdAt: reviewDate })
    }
  }
  if (stage === 'APPROVED') {
    reviewDate = new Date(reviewDate.getTime() + 4 * day)
    proposalReviews.push({ id: `PR${prjId.slice(3)}-3`, proposalId: proposal.id, stage: 'APPROVED', action: 'ADMIN_APPROVE', reviewerId: adminReviewerId, reviewerName: adminReviewerId === 'ADM001' ? 'System Administrator' : 'Faculty Administrator', comment: 'All requirements met. Final approval granted — project may proceed.', createdAt: reviewDate })
  }
})
// PRJ009 shows a full reject → revise → approve cycle for realism.
;(() => {
  const prjId = 'PRJ009'; const proposal = proposals.find((p) => p.id === `PROP${prjId.slice(3)}`)!
  const project = prjById[prjId]
  proposal.stage = 'SUBMITTED'
  const base = new Date(now - 40 * day)
  proposalReviews.push(
    { id: `PR${prjId.slice(3)}-2`, proposalId: proposal.id, stage: 'REJECTED', action: 'SUPERVISOR_REJECT', reviewerId: project.supervisorId, reviewerName: project.supervisorName, comment: changeRequestComments[0], createdAt: new Date(base.getTime() + 3 * day) },
    { id: `PR${prjId.slice(3)}-3`, proposalId: proposal.id, stage: 'SUBMITTED', action: 'SUBMIT', reviewerId: 'STU009', reviewerName: stuById['STU009'].name, comment: 'Revised proposal addressing supervisor feedback — added evaluation metrics.', createdAt: new Date(base.getTime() + 6 * day) },
  )
})()

// ── Submissions (weekly progress reports, defense requests, final reports) ──
export const submissions: any[] = []
const progressNotesPool = [
  'Completed the database schema design and initial ER diagram.',
  'Implemented user authentication and role-based access control.',
  'Finished the core CRUD modules; starting UI polish next week.',
  'Integrated the third-party API and resolved the rate-limit issue.',
  'Wrote unit tests for the service layer; coverage now at 70%.',
  'Deployed staging build; fixed responsive layout bugs on mobile.',
  'Completed user testing with 10 participants; incorporating feedback.',
  'Refactored the backend for the new requirements from last review.',
]
const supervisorFeedbackPool = [
  'Solid progress this week — the implementation looks clean. Keep going.',
  'Good milestone. Please add automated tests before the next submission.',
  'Well documented. Approved to proceed to the next phase.',
  'Nice work resolving the blocking issue from last week.',
]

let subCounter = 0
projectRoster.forEach(([prjId, title, stuId], i) => {
  const student = stuById[stuId]
  const project = prjById[prjId]
  const weeksElapsed = project.status === 'COMPLETED' ? 14 : project.status === 'UNDER_REVIEW' ? 12 : project.status === 'OVERDUE' ? 8 : 5 + (i % 6)

  for (let w = 1; w <= Math.min(weeksElapsed, 6); w++) {
    subCounter++
    const submittedAt = new Date(now - (weeksElapsed - w) * 7 * day)
    const isLatest = w === Math.min(weeksElapsed, 6)
    const status = isLatest && (project.status === 'IN_PROGRESS' || project.status === 'OVERDUE') && i % 3 === 0
      ? 'PENDING'
      : (i % 7 === 0 && w === 3 ? 'CHANGES_REQUESTED' : 'APPROVED')
    submissions.push({
      id: `SUB${String(subCounter).padStart(4, '0')}`,
      type: 'WEEKLY_REPORT',
      title: `Week ${w * 2} Progress Report — ${title}`,
      studentId: stuId, studentName: student.name, studentAvatar: student.avatar,
      supervisorId: project.supervisorId, projectId: prjId, projectName: title,
      priority: status === 'CHANGES_REQUESTED' ? 'IMPORTANT' : 'NORMAL',
      status,
      feedback: status === 'CHANGES_REQUESTED' ? changeRequestComments[w % changeRequestComments.length] : (status === 'APPROVED' ? supervisorFeedbackPool[w % supervisorFeedbackPool.length] : null),
      submittedAt,
      reviewedAt: status === 'PENDING' ? null : new Date(submittedAt.getTime() + day),
    })
  }

  // Defense request + final report for projects that are done or under review.
  if (project.status === 'COMPLETED' || project.status === 'UNDER_REVIEW') {
    subCounter++
    submissions.push({
      id: `SUB${String(subCounter).padStart(4, '0')}`,
      type: 'DEFENSE_REQUEST',
      title: `Request to schedule defense for ${title}`,
      studentId: stuId, studentName: student.name, studentAvatar: student.avatar,
      supervisorId: project.supervisorId, projectId: prjId, projectName: title,
      priority: 'URGENT',
      status: 'APPROVED',
      feedback: 'Defense request approved — see calendar for the scheduled slot.',
      submittedAt: new Date(now - (project.status === 'COMPLETED' ? 20 : 6) * day),
      reviewedAt: new Date(now - (project.status === 'COMPLETED' ? 19 : 5) * day),
    })
  }
  if (project.status === 'COMPLETED') {
    subCounter++
    submissions.push({
      id: `SUB${String(subCounter).padStart(4, '0')}`,
      type: 'FINAL_REPORT',
      title: `Final Report — ${title}`,
      studentId: stuId, studentName: student.name, studentAvatar: student.avatar,
      supervisorId: project.supervisorId, projectId: prjId, projectName: title,
      priority: 'IMPORTANT',
      status: 'APPROVED',
      feedback: 'Final report meets all requirements. Great work this semester.',
      submittedAt: new Date(now - 8 * day),
      reviewedAt: new Date(now - 6 * day),
    })
  }
  progressNotesPool // referenced for future extension; keeps pool from being flagged unused if trimmed later
})

// ── Meetings (supervisor ↔ their 3 students) ─────────────────────────────
export const meetings: any[] = []
const meetingTitles = ['Weekly Progress Sync', 'Mid-term Review', 'Technical Deep-dive', 'Pre-defense Checkpoint']
supervisors.forEach((sup, si) => {
  const mine = students.filter((s) => s.supervisorId === sup.id)
  meetingTitles.forEach((title, mi) => {
    const date = new Date(now - (21 - mi * 7) * day + 32400000)
    const participants = [{ name: sup.name, avatar: sup.avatar, rsvp: 'YES' }, ...mine.map((s) => ({ name: s.name, avatar: s.avatar, rsvp: ['YES', 'YES', 'MAYBE'][mi % 3] }))]
    meetings.push({
      id: `MTG-${sup.id}-${mi + 1}`,
      title: `${title} — ${sup.name}'s Group`,
      description: 'Group check-in to review progress, unblock issues, and align on next steps.',
      coverImage: cover(['1517245386807-bb43f82c33c4', '1497215728101-856f4ea42174', '1524178232363-1fbf6f419005'][mi % 3]),
      date, duration: 45,
      location: ['Engineering Hall B204', 'ITE Meeting Room 2', 'Innovation Lab 3'][si % 3],
      participants: JSON.stringify(participants),
      agenda: JSON.stringify([{ topic: 'Progress since last meeting', minutes: 15 }, { topic: 'Blockers & risks', minutes: 10 }, { topic: 'Next milestones', minutes: 15 }, { topic: 'Q&A', minutes: 5 }]),
      notes: date.getTime() < now ? 'All students reported steady progress; two blockers identified and assigned owners.' : null,
      attachments: JSON.stringify([{ name: 'MeetingAgenda.pdf', size: '180 KB' }]),
      actionItems: JSON.stringify(mine.map((s, k) => ({ task: `Follow up on ${['API integration', 'database indexing', 'UI polish'][k % 3]}`, assignee: s.name, due: new Date(date.getTime() + 5 * day).toISOString(), status: date.getTime() < now ? 'DONE' : 'OPEN' }))),
      status: date.getTime() < now ? 'COMPLETED' : 'SCHEDULED',
    })
  })
})

// ── Notifications ────────────────────────────────────────────────────────
export const notifications: any[] = []
let notifId = 0
function addNotif(recipientId: string | null, actorName: string, message: string, type: string, priority: string, read: boolean, link: string) {
  notifId++
  notifications.push({ id: `NOTIF${String(notifId).padStart(4, '0')}`, recipientId, actorName, actorAvatar: actorName === 'System' ? null : avatar(actorName), message, type, priority, read, link, imageUrl: null })
}
submissions.filter((s) => s.status !== 'PENDING').slice(0, 40).forEach((s) => {
  const sup = supById[s.supervisorId]
  addNotif(s.studentId, sup.name, s.status === 'APPROVED' ? `approved your submission "${s.title}"` : `requested changes on "${s.title}"`, s.status === 'APPROVED' ? 'APPROVAL' : 'COMMENT', s.status === 'CHANGES_REQUESTED' ? 'IMPORTANT' : 'NORMAL', Math.random() > 0.4, `/projects`)
})
proposals.filter((p) => p.stage === 'APPROVED').slice(0, 15).forEach((p) => {
  addNotif(p.studentId, p.adminReviewerId === 'ADM001' ? 'System Administrator' : 'Faculty Administrator', `approved your project proposal "${p.title}"`, 'APPROVAL', 'IMPORTANT', Math.random() > 0.5, '/proposals')
})
projects.filter((p) => p.status === 'OVERDUE').forEach((p) => {
  addNotif(null, 'System', `Project deadline for "${p.title}" has passed — please update your supervisor.`, 'DEADLINE', 'URGENT', false, '/projects')
})
meetings.slice(0, 20).forEach((m) => {
  const participants = JSON.parse(m.participants)
  const studentParticipant = students.find((s) => participants.some((p: any) => p.name === s.name))
  if (studentParticipant) addNotif(studentParticipant.id, 'System', `Meeting "${m.title}" is scheduled for ${new Date(m.date).toDateString()}`, 'SYSTEM', 'NORMAL', m.status === 'COMPLETED', '/meetings')
})

// ── Defense schedule (CalendarEvent, type DEFENSE) ───────────────────────
export const calendarEvents: any[] = []
const defenseVenues = ['Main Auditorium', 'ITE Conference Hall', 'Engineering Hall B204', 'Innovation Lab 3']
projects.filter((p) => p.status === 'COMPLETED' || p.status === 'UNDER_REVIEW').forEach((p, i) => {
  const proj = projectRoster.find(([id]) => id === p.id)!
  const student = stuById[proj[2]]
  const start = new Date(now + (p.status === 'COMPLETED' ? -3 : 12 + i * 2) * day + 32400000)
  calendarEvents.push({
    id: `CAL-DEF-${p.id}`,
    title: `Final Defense — ${p.title}`,
    description: `Thesis defense for ${student.name}, supervised by ${p.supervisorName}.`,
    type: 'DEFENSE',
    start, end: new Date(start.getTime() + 45 * 60000),
    location: defenseVenues[i % defenseVenues.length],
    color: 'rose',
    ownerId: student.id,
    visibility: 'PROJECT',
    createdBy: 'ADM001',
    facultyId: null,
    projectId: p.id,
    isCompleted: p.status === 'COMPLETED',
    recurrence: 'NONE',
    reminder: 60,
  })
})
// A handful of global academic milestones relevant to the defense season.
;[
  { title: 'Final Year Project Submission Deadline', dayOffset: 25, color: 'orange' },
  { title: 'Defense Schedule Published', dayOffset: 18, color: 'violet' },
  { title: 'Final Defense Week Begins', dayOffset: 30, color: 'rose' },
].forEach((e, i) => {
  const start = new Date(now + e.dayOffset * day + 32400000)
  calendarEvents.push({
    id: `CAL-GLOBAL-${i}`, title: e.title, description: 'University-wide academic milestone for the Final Year Project cycle.',
    type: e.title.includes('Submission') ? 'SUBMISSION_DEADLINE' : 'UNIVERSITY_EVENT',
    start, end: new Date(start.getTime() + 2 * 3600000),
    location: 'Campus-wide', color: e.color, ownerId: null, visibility: 'GLOBAL', createdBy: 'ADM001',
    facultyId: null, projectId: null, isCompleted: false, recurrence: 'NONE', reminder: 1440,
  })
})

// ── Activities (feeds the dashboard heatmap / weekly bars) ───────────────
export const activities: any[] = []
let actId = 0
submissions.forEach((s) => {
  actId++
  const student = stuById[s.studentId]
  activities.push({
    id: `ACT${String(actId).padStart(4, '0')}`,
    actorId: s.studentId, actorName: student.name, actorAvatar: student.avatar,
    verb: 'SUBMITTED', objectName: s.title, objectLink: '/projects', context: s.projectName,
    iconType: 'ACTIVITY', createdAt: s.submittedAt,
  })
  if (s.status === 'APPROVED' || s.status === 'CHANGES_REQUESTED') {
    actId++
    const sup = supById[s.supervisorId]
    activities.push({
      id: `ACT${String(actId).padStart(4, '0')}`,
      actorId: s.supervisorId, actorName: sup.name, actorAvatar: sup.avatar,
      verb: s.status === 'APPROVED' ? 'APPROVED' : 'REJECTED', objectName: s.title, objectLink: '/projects', context: s.projectName,
      iconType: 'APPROVAL', createdAt: s.reviewedAt || s.submittedAt,
    })
  }
})
