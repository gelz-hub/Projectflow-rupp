
import { db } from '../src/lib/db'
import { hashPassword } from '../src/lib/password'
import { linkProjectMembers } from './link-project-members'

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`

const avatar = (seed: string) =>
  `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed)}&radius=50`

const cover = (q: string) => img(q, 1600, 900)

const departments = [
  { name: 'IT Engineering', slug: 'ite', coverImage: cover('1517694712202-14dd9538aa97'), description: 'Department of IT Engineering (ITE) — software engineering, networks, AI, and cybersecurity for Cambodia\'s digital future.', mission: 'To cultivate highly-qualified IT engineers who drive innovation and digital transformation in Cambodia and beyond.', studentCount: 1240, projectCount: 86, publicationCount: 312 },
  { name: 'Institute for International Studies and Public Policy', slug: 'iispp', coverImage: cover('1454165804606-c3d57bc86b40'), description: 'IISPP — international relations, public policy, diplomacy, and global affairs research.', mission: 'To advance knowledge and policy solutions for Cambodia\'s engagement with the international community.', studentCount: 680, projectCount: 42, publicationCount: 156 },
  { name: 'Institute of Foreign Languages', slug: 'ifl', coverImage: cover('1503676260728-1c00da094a0b'), description: 'IFL — language education, linguistics, translation studies, and cross-cultural communication.', mission: 'To foster multilingual competence and intercultural understanding across the region.', studentCount: 1520, projectCount: 38, publicationCount: 124 },
  { name: 'Faculty of Science', slug: 'fos', coverImage: cover('1518152006812-edab29b069ac'), description: 'FOS — mathematics, physics, chemistry, biology, and environmental science.', mission: 'To advance scientific knowledge and discovery for the benefit of society.', studentCount: 980, projectCount: 64, publicationCount: 245 },
  { name: 'Faculty of Engineering', slug: 'foe', coverImage: cover('1581092160562-40aa08e78837'), description: 'FOE — civil, mechanical, electrical, and industrial engineering disciplines.', mission: 'To produce engineers who build resilient, sustainable infrastructure for Cambodia.', studentCount: 1120, projectCount: 72, publicationCount: 198 },
  { name: 'Faculty of Development Studies', slug: 'fds', coverImage: cover('1497486751825-1233686d5d80'), description: 'FDS — development economics, rural development, and social policy research.', mission: 'To generate knowledge that supports equitable and sustainable development.', studentCount: 540, projectCount: 36, publicationCount: 112 },
  { name: 'Faculty of Education', slug: 'foed', coverImage: cover('1503676260728-1c00da094a0b'), description: 'Teacher training, educational leadership, curriculum studies, and pedagogy.', mission: 'To shape the next generation of educators and education leaders in Cambodia.', studentCount: 720, projectCount: 28, publicationCount: 89 },
  { name: 'Faculty of Social Science and Humanities', slug: 'fssh', coverImage: cover('1521587760476-6c12a4b040da'), description: 'FSSH — history, philosophy, sociology, psychology, and cultural studies.', mission: 'To deepen understanding of human society, culture, and thought in Cambodia and Southeast Asia.', studentCount: 880, projectCount: 44, publicationCount: 167 },
]

const facultyNames = ['Dr. Sarah Chen', 'Prof. Marcus Lin', 'Dr. Elena Rodriguez', 'Prof. James Okoro', 'Dr. Yuki Tanaka', 'Prof. Amira Hassan', 'Dr. Liam Bennett', 'Prof. Sofia Conti']
const studentNames = ['Alex Morgan', 'Priya Sharma', 'Diego Ramirez', 'Mei Lin', 'Omar Khalil', 'Emma Wilson', 'Hiroshi Sato', 'Aisha Mohamed', 'Lucas Müller', 'Sofia Petrova', 'Noah Cohen', 'Isabella Rossi', 'Kenji Watanabe', 'Fatima Al-Zahra', 'Ethan Park']

// 3 demo login accounts — one per role
// student@rupp.edu.kh / student123  → Sophea Chhay (Student, ITE)
// supervisor@rupp.edu.kh / supervisor123  → Dr. Sarah Chen (Supervisor, ITE)
// admin@rupp.edu.kh / admin123  → RUPP Admin (Administrator)
const demoAccounts: any[] = [
  {
    id: 'demo-student',
    name: 'Sophea Chhay',
    email: 'student@rupp.edu.kh',
    password: 'student123',
    avatar: avatar('Sophea Chhay'),
    role: 'STUDENT',
    title: 'Senior',
    bio: 'Senior IT Engineering student at ITE. Interested in AI/ML, Khmer NLP, and full-stack web development.',
    coverImage: cover('1522202176988-66273c2fd55f'),
    departmentId: 'ite',
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    portfolio: 'https://example.com',
    location: 'Phnom Penh, Cambodia',
    skills: JSON.stringify([
      { name: 'React', level: 88 },
      { name: 'TypeScript', level: 82 },
      { name: 'Python', level: 75 },
      { name: 'Machine Learning', level: 68 },
      { name: 'Khmer NLP', level: 70 },
    ]),
    languages: JSON.stringify(['JavaScript', 'TypeScript', 'Python', 'Khmer']),
  },
  {
    id: 'demo-supervisor',
    name: 'Dr. Sarah Chen',
    email: 'supervisor@rupp.edu.kh',
    password: 'supervisor123',
    avatar: avatar('Dr. Sarah Chen'),
    role: 'SUPERVISOR',
    title: 'Associate Professor',
    bio: 'Associate Professor at ITE. Supervises 6 undergraduate research projects in AI, NLP, and computer vision.',
    coverImage: cover('1517245386807-bb43f82c33c4'),
    departmentId: 'ite',
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    portfolio: 'https://example.com',
    location: 'Phnom Penh, Cambodia',
    skills: JSON.stringify(['Research', 'Mentoring', 'AI/ML', 'Khmer NLP', 'Curriculum Design']),
    languages: JSON.stringify(['Python', 'R', 'MATLAB']),
  },
  {
    id: 'demo-admin',
    name: 'RUPP Administrator',
    email: 'admin@rupp.edu.kh',
    password: 'admin123',
    avatar: avatar('RUPP Administrator'),
    role: 'ADMIN',
    title: 'System Administrator',
    bio: 'RUPP IT office administrator. Manages accounts, departments, content moderation, and platform settings across all faculties.',
    coverImage: cover('1454165804606-c3d57bc86b40'),
    departmentId: 'ite',
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    portfolio: 'https://example.com',
    location: 'Phnom Penh, Cambodia',
    skills: JSON.stringify(['Administration', 'User Management', 'Policy', 'IT Operations']),
    languages: JSON.stringify(['Shell', 'Python']),
  },
]

const users: any[] = [...demoAccounts]
facultyNames.forEach((name, i) => {
  users.push({
    id: `fac-${i}`,
    name,
    email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@uni.edu',
    avatar: avatar(name),
    role: 'FACULTY',
    title: i % 2 === 0 ? 'Associate Professor' : 'Full Professor',
    bio: `Researcher and educator with a focus on ${['distributed systems', 'machine learning', 'quantum computing', 'robotics', 'biomedical imaging', 'sustainable energy', 'HCI', 'optimization'][i % 8]}.`,
    coverImage: cover('1517245386807-bb43f82c33c4'),
    departmentId: departments[i % departments.length].slug,
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    portfolio: 'https://example.com',
    skills: JSON.stringify(['Research', 'Mentoring', 'Writing', 'Analysis']),
    languages: JSON.stringify(['Python', 'R', 'MATLAB']),
  })
})
studentNames.forEach((name, i) => {
  users.push({
    id: `stu-${i}`,
    name,
    email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@student.uni.edu',
    avatar: avatar(name),
    role: 'STUDENT',
    title: ['Senior', 'Junior', 'Sophomore', 'Graduate'][i % 4],
    bio: `Student researcher passionate about ${['web technologies', 'AI/ML', 'data science', 'embedded systems', 'design', 'robotics', 'cloud computing', 'cybersecurity'][i % 8]}.`,
    coverImage: cover(['1522202176988-66273c2fd55f', '1517245386807-bb43f82c33c4', '1497486751825-1233686d5d80', '1518770660439-4636190af475', '1531497865144-0464ef8fb9a9'][i % 5]),
    departmentId: departments[i % departments.length].slug,
    // Assign each student to a supervisor (rotate through demo-supervisor + faculty)
    supervisorId: i % 3 === 0 ? 'demo-supervisor' : `fac-${i % facultyNames.length}`,
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    portfolio: 'https://example.com',
    skills: JSON.stringify([
      { name: 'React', level: 90 },
      { name: 'TypeScript', level: 85 },
      { name: 'Python', level: 75 },
      { name: 'Machine Learning', level: 70 },
    ]),
    languages: JSON.stringify(['JavaScript', 'TypeScript', 'Python', 'Go']),
  })
})

const contentTypes = ['NEWS', 'ANNOUNCEMENT', 'EVENT', 'RESEARCH', 'SCHOLARSHIP', 'SEMINAR', 'WORKSHOP', 'ACADEMIC_CALENDAR', 'COMPETITION']
const contentCovers = [
  '1523240795612-9a054b0db644',
  '1456513080510-7bf3a84b82f8',
  '1540575467063-178a50c2df87',
  '1532094349884-543bc11b234d',
  '1503676260728-1c00da094a0b',
  '1517048676732-d65bc937f952',
  '1561070791-2526d30994b5',
  '1434030216411-0b793f4b4173',
  '1551434678-e076c223a692',
]
const contentTitles: [string, string, string][] = [
  ['RUPP Launches New AI Research Lab at ITE', 'NEWS', 'A state-of-the-art facility dedicated to AI research opened its doors at the Department of IT Engineering today.'],
  ['Spring 2025 Scholarship Applications Now Open', 'ANNOUNCEMENT', 'Applications for merit and need-based scholarships for RUPP students are now being accepted.'],
  ['RUPP Annual TechFest 2025 — Three Days of Innovation', 'EVENT', 'Join us for talks, hackathons, and demos from students across all RUPP faculties.'],
  ['Breakthrough in Khmer NLP Published by ITE Researchers', 'RESEARCH', 'Our IT Engineering team demonstrates a new approach to Khmer language processing.'],
  ['Fulbright Scholarship — Eligibility & Application Workshop', 'SCHOLARSHIP', 'Learn how RUPP students can craft a competitive Fulbright application.'],
  ['Distinguished Lecture: The Future of Smart Cities in Cambodia', 'SEMINAR', 'Prof. Marcus Lin explores the next decade of urban technology in Phnom Penh.'],
  ['Hands-on Workshop: Building LLM-powered Applications in Khmer', 'WORKSHOP', 'A practical session on RAG, fine-tuning, and production deployment for Khmer-language apps.'],
  ['RUPP Academic Calendar 2025–2026 Released', 'ACADEMIC_CALENDAR', 'Plan ahead — key dates for registration, exams, and Khmer New Year break are now available.'],
  ['Cambodian National Hackathon: Code for the Mekong', 'COMPETITION', 'A 48-hour hackathon challenging RUPP students to build solutions for the Mekong region.'],
  ['New Cybersecurity Center Partners with Ministry of Posts', 'NEWS', 'The center at ITE will host joint research and a new master track starting fall.'],
  ['RUPP Library Extended Hours During Finals Week', 'ANNOUNCEMENT', 'All campus libraries will operate 24/7 from December 9 through December 20.'],
  ['RUPP Career Fair — Spring 2025', 'EVENT', 'Connect with 80+ employers across tech, finance, NGOs, and engineering in Phnom Penh.'],
  ['Novel Water Purification Tech Developed in FOS Lab', 'RESEARCH', 'A cheaper, scalable approach to rural water treatment moves closer to field trials.'],
  ['Japan MEXT Scholarship Information Session at IISPP', 'SCHOLARSHIP', 'Discover pathways to fully-funded graduate study in Japan for RUPP students.'],
  ['Bioinformatics Seminar: Rice Genome Analysis', 'SEMINAR', 'Dr. Elena Rodriguez shares methods for analyzing the rice genome at FOS.'],
]

const contents: any[] = contentTitles.map(([title, type, excerpt], i) => {
  const author = facultyNames[i % facultyNames.length]
  return {
    id: `c-${i}`,
    type,
    title,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    excerpt,
    body: `${excerpt}\n\nIn this article we explore the details, the people involved, and the road ahead. The initiative brings together faculty, students, and industry partners to drive meaningful impact across the campus and beyond.\n\nLead researchers describe the work as "a significant step forward" for the field. The project has been in development for over eighteen months and was made possible through a combination of internal funding and external grants.\n\n## What comes next\n\nOver the coming months, the team plans to expand the scope of the work, publish additional findings, and engage with the broader community through workshops and open lectures. Students interested in joining the effort are encouraged to reach out to the department office.\n\n## Get involved\n\nWhether you are a student looking for a research opportunity, a faculty member seeking collaboration, or an industry partner — there is a place for you in this initiative. Visit the department page or attend the upcoming information session to learn more.`,
    coverImage: cover(contentCovers[i % contentCovers.length]),
    gallery: JSON.stringify([
      img(contentCovers[(i + 1) % contentCovers.length]),
      img(contentCovers[(i + 2) % contentCovers.length]),
      img(contentCovers[(i + 3) % contentCovers.length]),
      img(contentCovers[(i + 4) % contentCovers.length]),
    ]),
    category: type,
    tags: JSON.stringify(['innovation', 'research', 'students']),
    authorName: author,
    authorAvatar: avatar(author),
    readTime: 3 + (i % 7),
    likes: 12 + i * 7,
    bookmarks: 4 + i * 3,
    eventDate: type === 'EVENT' || type === 'SEMINAR' || type === 'WORKSHOP' || type === 'COMPETITION' ? new Date(Date.now() + (i + 3) * 86400000) : null,
    eventLocation: type === 'EVENT' || type === 'SEMINAR' || type === 'WORKSHOP' || type === 'COMPETITION' ? ['Main Auditorium', 'Engineering Hall B204', 'Innovation Lab 3', 'Student Center'][i % 4] : null,
    featured: i < 4,
    departmentId: departments[i % departments.length].slug,
  }
})

const projectStatuses = ['IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'OVERDUE']
const projects: any[] = []
const projectTitles = [
  'Neural Compression for Edge Devices',
  'Sustainable Microgrid Controller',
  'Bimanual Surgical Robot',
  'CRISPR-based Diagnostic Platform',
  'Generative Design for Lightweight Structures',
  'Real-time Sign Language Translator',
  'Autonomous Drone Swarm for Search & Rescue',
  'Blockchain-based Academic Credentialing',
  'Smart Greenhouse IoT System',
  'Low-power Wearable ECG Monitor',
  'Federated Learning for Healthcare',
  'AR-guided Anatomy Tutor',
]
projectTitles.forEach((title, i) => {
  const sup = facultyNames[i % facultyNames.length]
  // Wrap around with modulo so every project gets 3 team members, regardless of index.
  const members = Array.from({ length: 3 }, (_, k) => studentNames[(i * 2 + k) % studentNames.length])
    .map((n) => ({ name: n, avatar: avatar(n) }))
  // The flagship demo project (p-0) is supervised by the demo-supervisor account and
  // includes the demo-student as a team member, so the "student submits a weekly report ->
  // supervisor reviews it" flow works end-to-end when logged in as the two demo accounts.
  if (i === 0) {
    members.unshift({ name: 'Sophea Chhay', avatar: avatar('Sophea Chhay') })
  }
  projects.push({
    id: `p-${i}`,
    title,
    description: 'A research project pushing the boundaries of the field through interdisciplinary collaboration.',
    coverImage: cover(['1518770660439-4636190af475', '1555066931-4365d14bab8c', '1531297484001-80022131f5a1', '1451187580459-43490279c0fa', '1581091226825-a6a2a5aee158', '1517245386807-bb43f82c33c4', '1485827404703-89b55fcc595e', '1558494949-ef010cbdcc31', '1551288049-bebda4e38f71', '1576091160550-2173dba999ef'][i % 10]),
    status: projectStatuses[i % 4],
    progress: [25, 45, 60, 78, 90, 100, 35, 55, 70, 88, 42, 65][i % 12],
    deadline: new Date(Date.now() + (i + 1) * 5 * 86400000),
    supervisorId: i === 0 ? 'demo-supervisor' : `fac-${i % facultyNames.length}`,
    supervisorName: sup,
    supervisorAvatar: avatar(sup),
    departmentId: departments[i % departments.length].slug,
    teamMembers: JSON.stringify(members),
    tags: JSON.stringify(['research', 'innovation', i % 2 ? 'AI' : 'systems']),
    featured: i < 6,
  })
})

const galleryCats = ['CAMPUS', 'EVENTS', 'GRADUATION', 'LABORATORIES', 'HACKATHONS', 'CLASSROOMS', 'WORKSHOPS', 'RESEARCH_LABS']
const galleryPhotos: [string, string][] = [
  ['1456513080510-7bf3a84b82f8', 'Open Books in a Library'],
  ['1562774053-701939374585', 'Spring Graduation Ceremony'],
  ['1540575467063-178a50c2df87', 'TechFest Main Stage'],
  ['1532094349884-543bc11b234d', 'Robotics Laboratory'],
  ['1504384308090-c894fdcc538d', 'Hackathon 2024'],
  ['1581092580497-e0d23cbdf1dc', 'Smart Classroom'],
  ['1518770660439-4636190af475', 'Workshop on AI'],
  ['1518152006812-edab29b069ac', 'Microscopes in a Laboratory'],
  ['1497486751825-1233686d5d80', 'Student Commons'],
  ['1517245386807-bb43f82c33c4', 'Convocation Hall'],
  ['1551434678-e076c223a692', 'Engineering Wing'],
  ['1564013799919-ab600027ffc6', 'Architecture Studio'],
  ['1581092160562-40aa08e78837', 'Power Systems Lab'],
  ['1581092918056-0c4c3acd3789', 'Mechanical Workshop'],
  ['1531497865144-0464ef8fb9a9', 'Innovation Hub'],
  ['1497215728101-856f4ea42174', 'Open Day 2024'],
  ['1606761568499-6d2451b23c66', 'Robotics Competition'],
  ['1556761175-b413da4baf72', 'Team Collaboration'],
]
// These two say that they are stock pictures (docs/DEMO_PICTURES.md).
const STOCK = new Set([0, 7])
const gallery: any[] = galleryPhotos.map(([id, title], i) => ({
  id: `g-${i}`,
  title,
  url: img(id, 1200, 900),
  thumbnail: img(id, 600, 450),
  category: galleryCats[i % galleryCats.length],
  description: STOCK.has(i) ? 'Free stock picture from Unsplash.' : `${title} — captured during the 2024 academic year.`,
  author: STOCK.has(i) ? 'Unsplash' : facultyNames[i % facultyNames.length],
  width: 1200,
  height: [600, 900, 750, 800][i % 4],
}))

const notifications: any[] = []
// Every notification belongs to one person (see GET/PATCH /api/notifications).
const notifTemplates: [string, string, string, string, string][] = [
  ['Sarah Chen', 'approved your weekly report', 'APPROVAL', 'IMPORTANT', 'demo-student'],
  ['Marcus Lin', 'mentioned you in the Quantum project', 'MENTION', 'URGENT', 'demo-student'],
  ['System', 'Project deadline approaching in 2 days', 'DEADLINE', 'URGENT', 'demo-student'],
  ['Elena Rodriguez', 'commented on your submission', 'COMMENT', 'NORMAL', 'demo-student'],
  ['James Okoro', 'assigned you a new task', 'ASSIGNMENT', 'IMPORTANT', 'demo-supervisor'],
  ['System', 'Your defense has been scheduled', 'SYSTEM', 'NORMAL', 'demo-student'],
  ['Liam Bennett', 'uploaded a new file to Shared Docs', 'SYSTEM', 'NORMAL', 'demo-supervisor'],
  ['Sofia Conti', 'rejected the proposal draft', 'SYSTEM', 'URGENT', 'demo-student'],
]
notifTemplates.forEach(([name, msg, type, prio, recipientId], i) => {
  notifications.push({
    id: `n-${i}`,
    recipientId,
    actorName: name,
    actorAvatar: name === 'System' ? null : avatar(name),
    message: msg,
    type,
    priority: prio,
    read: i > 3,
    link: '/projects',
    imageUrl: i % 3 === 0 ? img(contentCovers[i % contentCovers.length], 80, 80) : null,
  })
})

const activities: any[] = []
const verbs = ['SUBMITTED', 'UPLOADED', 'APPROVED', 'COMMENTED', 'REJECTED', 'SCHEDULED', 'COMPLETED']
const objects = ['weekly report', 'project proposal', 'source code', 'data set', 'final thesis', 'meeting notes', 'review feedback']
for (let i = 0; i < 24; i++) {
  const name = studentNames[i % studentNames.length]
  activities.push({
    id: `a-${i}`,
    actorName: name,
    actorAvatar: avatar(name),
    verb: verbs[i % verbs.length],
    objectName: objects[i % objects.length],
    objectLink: '/projects',
    context: i % 2 ? 'Quantum Error Correction' : 'Smart Greenhouse',
    iconType: ['ACTIVITY', 'UPLOAD', 'COMMENT', 'APPROVAL'][i % 4],
  })
}

const meetings: any[] = []
const meetingTitles = ['Weekly Supervisor Sync', 'Project Review — Quantum Lab', 'Thesis Defense Prep', 'Cross-department Collaboration', 'Industry Partner Update', 'Research Group Standup']
meetingTitles.forEach((title, i) => {
  const participants = [facultyNames[i % facultyNames.length], ...studentNames.slice(i, i + 3)].map((n, k) => ({ id: k === 0 ? `fac-${i % facultyNames.length}` : `stu-${i + k - 1}`, name: n, avatar: avatar(n), rsvp: ['YES', 'MAYBE', 'NO', 'YES'][i % 4] }))
  meetings.push({
    id: `m-${i}`,
    title,
    description: 'A working session to align on next steps and unblock any open items.',
    coverImage: cover(['1517245386807-bb43f82c33c4', '1497215728101-856f4ea42174', '1434030216411-0b793f4b4173'][i % 3]),
    date: new Date(Date.now() + i * 86400000 + 32400000),
    duration: 60,
    location: ['Engineering Hall B204', 'Student Center A102', 'Innovation Lab 3', 'Main Auditorium'][i % 4],
    participants: JSON.stringify(participants),
    agenda: JSON.stringify([
      { topic: 'Review last week', minutes: 10 },
      { topic: 'Blockers & risks', minutes: 15 },
      { topic: 'Action items', minutes: 20 },
      { topic: 'Open Q&A', minutes: 15 },
    ]),
    notes: 'Notes will be added during the meeting.',
    attachments: JSON.stringify([{ name: 'Agenda.pdf', size: '240 KB' }, { name: 'Q3_report.docx', size: '1.2 MB' }]),
    actionItems: JSON.stringify([
      { task: 'Update dataset documentation', assignee: studentNames[i % studentNames.length], due: new Date(Date.now() + 3 * 86400000).toISOString(), status: 'OPEN' },
      { task: 'Schedule follow-up with industry partner', assignee: facultyNames[i % facultyNames.length], due: new Date(Date.now() + 5 * 86400000).toISOString(), status: 'IN_PROGRESS' },
    ]),
    status: 'SCHEDULED',
  })
})

const calendarEvents: any[] = []

// Global university events (visible to everyone, created by admin)
const globalEvents = [
  { title: 'Khmer New Year Holiday', type: 'ACADEMIC_HOLIDAY', color: 'slate', dayOffset: 5, location: 'Campus closed' },
  { title: 'Semester 2 Final Exams', type: 'UNIVERSITY_EVENT', color: 'rose', dayOffset: 21, location: 'All exam halls' },
  { title: 'Project Submission Deadline', type: 'SUBMISSION_DEADLINE', color: 'orange', dayOffset: 14, location: 'Online' },
  { title: 'RUPP Graduation Ceremony', type: 'UNIVERSITY_EVENT', color: 'violet', dayOffset: 35, location: 'Main Auditorium' },
  { title: 'University Workshop: AI Ethics', type: 'WORKSHOP', color: 'cyan', dayOffset: 8, location: 'Engineering Hall' },
  { title: 'Royal Ploughing Day (Holiday)', type: 'ACADEMIC_HOLIDAY', color: 'slate', dayOffset: 12, location: 'Campus closed' },
]
globalEvents.forEach((e, i) => {
  const start = new Date(Date.now() + e.dayOffset * 86400000 + 32400000)
  calendarEvents.push({
    id: `ce-global-${i}`,
    title: e.title,
    description: 'University-wide event — visible to all RUPP students and staff.',
    type: e.type,
    start,
    end: new Date(start.getTime() + 2 * 60 * 60 * 1000),
    location: e.location,
    color: e.color,
    ownerId: null,
    visibility: 'GLOBAL',
    createdBy: 'demo-admin',
    isCompleted: false,
  })
})

// Personal events for the demo student (Sophea Chhay)
const studentEvents = [
  { title: 'Meeting with Dr. Chen', type: 'SUPERVISOR_MEETING', color: 'emerald', dayOffset: 1, location: 'Engineering Hall B204' },
  { title: 'Assignment: ML Project Report', type: 'PROJECT_DEADLINE', color: 'amber', dayOffset: 3, location: 'Submit online' },
  { title: 'Research: Khmer NLP dataset prep', type: 'PERSONAL', color: 'cyan', dayOffset: 2, location: 'Library' },
  { title: 'Presentation practice', type: 'PERSONAL', color: 'pink', dayOffset: 4, location: 'Study room' },
  { title: 'Weekly report due', type: 'SUBMISSION_DEADLINE', color: 'orange', dayOffset: 6, location: 'Online' },
  { title: 'Thesis Defense Prep', type: 'DEFENSE', color: 'rose', dayOffset: 10, location: 'ITE Lab' },
]
studentEvents.forEach((e, i) => {
  const start = new Date(Date.now() + e.dayOffset * 86400000 + 36000000)
  calendarEvents.push({
    id: `ce-student-${i}`,
    title: e.title,
    description: 'Personal event.',
    type: e.type,
    start,
    end: new Date(start.getTime() + 60 * 60 * 1000),
    location: e.location,
    color: e.color,
    ownerId: 'demo-student',
    visibility: 'PERSONAL',
    isCompleted: false,
  })
})

// Personal events for the demo supervisor (Dr. Sarah Chen)
const supervisorEvents = [
  { title: 'Supervisor sync with Sophea', type: 'SUPERVISOR_MEETING', color: 'emerald', dayOffset: 1, location: 'Office' },
  { title: 'Review queue: 4 pending', type: 'PERSONAL', color: 'amber', dayOffset: 0, location: 'Online' },
  { title: 'AI Lab open house', type: 'UNIVERSITY_EVENT', color: 'violet', dayOffset: 7, location: 'AI Lab' },
  { title: 'Faculty meeting', type: 'PERSONAL', color: 'cyan', dayOffset: 3, location: 'Faculty lounge' },
]
supervisorEvents.forEach((e, i) => {
  const start = new Date(Date.now() + e.dayOffset * 86400000 + 39600000)
  calendarEvents.push({
    id: `ce-supervisor-${i}`,
    title: e.title,
    description: 'Personal event.',
    type: e.type,
    start,
    end: new Date(start.getTime() + 60 * 60 * 1000),
    location: e.location,
    color: e.color,
    ownerId: 'demo-supervisor',
    visibility: 'PERSONAL',
    isCompleted: false,
  })
})

const testimonials = [
  { quote: 'RUPP ProjectFlow completely transformed how our department works. It feels like a product from a top-tier software company.', author: 'Dr. Sarah Chen', role: 'Associate Professor, ITE', avatar: avatar('Dr. Sarah Chen') },
  { quote: 'I finally have one place for my projects, deadlines, and research. The dashboard is gorgeous.', author: 'Sophea Chhay', role: 'Senior, IT Engineering', avatar: avatar('Sophea Chhay') },
  { quote: 'Adoption across all 8 faculties took less than a month. The team workspace is exceptional.', author: 'Prof. James Okoro', role: 'Dean, Faculty of Engineering', avatar: avatar('Prof. James Okoro') },
  { quote: 'Best university platform I have used in 20 years of teaching at RUPP.', author: 'Dr. Elena Rodriguez', role: 'Professor, Faculty of Science', avatar: avatar('Dr. Elena Rodriguez') },
]

// Sample conversations + messages for the chat feature
const conversations: any[] = [
  {
    id: 'conv-1',
    type: 'DIRECT',
    participants: JSON.stringify([
      { id: 'demo-student', name: 'Sophea Chhay', avatar: avatar('Sophea Chhay'), role: 'STUDENT' },
      { id: 'demo-supervisor', name: 'Dr. Sarah Chen', avatar: avatar('Dr. Sarah Chen'), role: 'SUPERVISOR' },
    ]),
    lastMessage: "Sure, let's schedule a meeting for Friday.",
    lastMessageAt: new Date(Date.now() - 30 * 60000),
    lastSenderId: 'demo-supervisor',
  },
  {
    id: 'conv-2',
    type: 'DIRECT',
    participants: JSON.stringify([
      { id: 'demo-student', name: 'Sophea Chhay', avatar: avatar('Sophea Chhay'), role: 'STUDENT' },
      { id: 'demo-admin', name: 'RUPP Administrator', avatar: avatar('RUPP Administrator'), role: 'ADMIN' },
    ]),
    lastMessage: 'Your account has been verified. Welcome to RUPP ProjectFlow!',
    lastMessageAt: new Date(Date.now() - 3 * 3600000),
    lastSenderId: 'demo-admin',
  },
  {
    id: 'conv-3',
    type: 'DIRECT',
    participants: JSON.stringify([
      { id: 'demo-supervisor', name: 'Dr. Sarah Chen', avatar: avatar('Dr. Sarah Chen'), role: 'SUPERVISOR' },
      { id: 'demo-admin', name: 'RUPP Administrator', avatar: avatar('RUPP Administrator'), role: 'ADMIN' },
    ]),
    lastMessage: 'The new AI lab is ready for the open house next week.',
    lastMessageAt: new Date(Date.now() - 26 * 3600000),
    lastSenderId: 'demo-admin',
  },
]

const messages: any[] = [
  // conv-1: student ↔ supervisor
  { id: 'msg-1', conversationId: 'conv-1', senderId: 'demo-student', senderName: 'Sophea Chhay', senderAvatar: avatar('Sophea Chhay'), body: 'Hi Dr. Chen, I wanted to discuss my weekly report — I am stuck on the data preprocessing step.', createdAt: new Date(Date.now() - 120 * 60000), read: true },
  { id: 'msg-2', conversationId: 'conv-1', senderId: 'demo-supervisor', senderName: 'Dr. Sarah Chen', senderAvatar: avatar('Dr. Sarah Chen'), body: 'Hi Sophea, no problem. Can you share the specific error you are seeing?', createdAt: new Date(Date.now() - 110 * 60000), read: true },
  { id: 'msg-3', conversationId: 'conv-1', senderId: 'demo-student', senderName: 'Sophea Chhay', senderAvatar: avatar('Sophea Chhay'), body: 'The tokenizer fails on Khmer Unicode characters with multi-byte sequences. I tried the standard BPE approach but it splits incorrectly.', createdAt: new Date(Date.now() - 100 * 60000), read: true },
  { id: 'msg-4', conversationId: 'conv-1', senderId: 'demo-supervisor', senderName: 'Dr. Sarah Chen', senderAvatar: avatar('Dr. Sarah Chen'), body: 'Good catch. For Khmer, you should use a syllable-based segmentation first, then apply BPE. I will send you a reference paper.', createdAt: new Date(Date.now() - 90 * 60000), read: true },
  { id: 'msg-5', conversationId: 'conv-1', senderId: 'demo-student', senderName: 'Sophea Chhay', senderAvatar: avatar('Sophea Chhay'), body: 'That would be amazing, thank you! Should I prepare anything for our next meeting?', createdAt: new Date(Date.now() - 60 * 60000), read: true },
  { id: 'msg-6', conversationId: 'conv-1', senderId: 'demo-supervisor', senderName: 'Dr. Sarah Chen', senderAvatar: avatar('Dr. Sarah Chen'), body: "Sure, let's schedule a meeting for Friday.", createdAt: new Date(Date.now() - 30 * 60000), read: false },
  // conv-2: student ↔ admin
  { id: 'msg-7', conversationId: 'conv-2', senderId: 'demo-student', senderName: 'Sophea Chhay', senderAvatar: avatar('Sophea Chhay'), body: 'Hello, I cannot log in with my student account. It says email not found.', createdAt: new Date(Date.now() - 5 * 3600000), read: true },
  { id: 'msg-8', conversationId: 'conv-2', senderId: 'demo-admin', senderName: 'RUPP Administrator', senderAvatar: avatar('RUPP Administrator'), body: 'Hi Sophea, I have checked — your account was using the old email format. I have updated it to student@rupp.edu.kh.', createdAt: new Date(Date.now() - 4 * 3600000), read: true },
  { id: 'msg-9', conversationId: 'conv-2', senderId: 'demo-admin', senderName: 'RUPP Administrator', senderAvatar: avatar('RUPP Administrator'), body: 'Your account has been verified. Welcome to RUPP ProjectFlow!', createdAt: new Date(Date.now() - 3 * 3600000), read: false },
  // conv-3: supervisor ↔ admin
  { id: 'msg-10', conversationId: 'conv-3', senderId: 'demo-supervisor', senderName: 'Dr. Sarah Chen', senderAvatar: avatar('Dr. Sarah Chen'), body: 'The AI lab equipment has arrived. When can we schedule the open house?', createdAt: new Date(Date.now() - 28 * 3600000), read: true },
  { id: 'msg-11', conversationId: 'conv-3', senderId: 'demo-admin', senderName: 'RUPP Administrator', senderAvatar: avatar('RUPP Administrator'), body: 'The new AI lab is ready for the open house next week.', createdAt: new Date(Date.now() - 26 * 3600000), read: false },
]

// ── Follow records — seed relationships so profiles show non-zero counts ──
const follows: any[] = []
// demo-student follows some faculty + some students
;['demo-supervisor', 'fac-0', 'fac-2', 'fac-4', 'stu-1', 'stu-3'].forEach((fid) => {
  follows.push({ id: `foll-s-${fid}`, followerId: 'demo-student', followingId: fid })
})
// demo-supervisor follows their students + some faculty
;['demo-student', 'stu-0', 'stu-3', 'stu-6', 'stu-9', 'fac-1', 'fac-3'].forEach((fid) => {
  follows.push({ id: `foll-sup-${fid}`, followerId: 'demo-supervisor', followingId: fid })
})
// Some students follow demo-student (back-followers)
;['stu-0', 'stu-1', 'stu-3', 'stu-6', 'stu-9', 'fac-0'].forEach((fid) => {
  follows.push({ id: `foll-back-${fid}`, followerId: fid, followingId: 'demo-student' })
})
// Some students follow demo-supervisor
;['stu-0', 'stu-3', 'stu-6'].forEach((fid) => {
  follows.push({ id: `foll-supback-${fid}`, followerId: fid, followingId: 'demo-supervisor' })
})
// Inter-student follows for richer counts
;['stu-0', 'stu-1', 'stu-3', 'stu-6', 'stu-9', 'stu-12'].forEach((fid, i) => {
  const target = `stu-${(i + 2) % 15}`
  if (fid !== target) follows.push({ id: `foll-inter-${i}`, followerId: fid, followingId: target })
})

// ── Submission records — for the Review Queue (supervisor's pending items) ──
const submissions: any[] = [
  {
    id: 'sub-0', type: 'WEEKLY_REPORT', title: 'Week 12 — Progress on Neural Compression',
    studentId: 'demo-student', studentName: 'Sophea Chhay', studentAvatar: avatar('Sophea Chhay'),
    supervisorId: 'demo-supervisor', projectId: 'p-0', projectName: 'Neural Compression for Edge Devices',
    priority: 'NORMAL', status: 'PENDING', submittedAt: new Date(Date.now() - 2 * 3600000),
  },
  {
    id: 'sub-1', type: 'PROJECT_PROPOSAL', title: 'Microgrid Controller — Final Proposal Draft',
    studentId: 'stu-0', studentName: 'Priya Sharma', studentAvatar: avatar('Priya Sharma'),
    supervisorId: 'demo-supervisor', projectId: 'p-1', projectName: 'Sustainable Microgrid Controller',
    priority: 'IMPORTANT', status: 'PENDING', submittedAt: new Date(Date.now() - 5 * 3600000),
  },
  {
    id: 'sub-2', type: 'DEFENSE_REQUEST', title: 'Request to schedule defense for Bimanual Surgical Robot',
    studentId: 'stu-3', studentName: 'Diego Ramirez', studentAvatar: avatar('Diego Ramirez'),
    supervisorId: 'demo-supervisor', projectId: 'p-2', projectName: 'Bimanual Surgical Robot',
    priority: 'URGENT', status: 'PENDING', submittedAt: new Date(Date.now() - 26 * 3600000),
  },
  {
    id: 'sub-3', type: 'WEEKLY_REPORT', title: 'Week 12 — CRISPR Diagnostic progress',
    studentId: 'stu-6', studentName: 'Mei Lin', studentAvatar: avatar('Mei Lin'),
    supervisorId: 'demo-supervisor', projectId: 'p-3', projectName: 'CRISPR-based Diagnostic Platform',
    priority: 'NORMAL', status: 'PENDING', submittedAt: new Date(Date.now() - 48 * 3600000),
  },
  {
    id: 'sub-4', type: 'WEEKLY_REPORT', title: 'Week 11 — Sign Language Translator milestone',
    studentId: 'stu-9', studentName: 'Omar Khalil', studentAvatar: avatar('Omar Khalil'),
    supervisorId: 'demo-supervisor', projectId: 'p-5', projectName: 'Real-time Sign Language Translator',
    priority: 'NORMAL', status: 'APPROVED', submittedAt: new Date(Date.now() - 6 * 86400000), reviewedAt: new Date(Date.now() - 5 * 86400000),
  },
  {
    id: 'sub-5', type: 'PROJECT_PROPOSAL', title: 'Drone Swarm — revised proposal',
    studentId: 'stu-12', studentName: 'Emma Wilson', studentAvatar: avatar('Emma Wilson'),
    supervisorId: 'demo-supervisor', projectId: 'p-6', projectName: 'Autonomous Drone Swarm for Search & Rescue',
    priority: 'IMPORTANT', status: 'CHANGES_REQUESTED', submittedAt: new Date(Date.now() - 8 * 86400000), reviewedAt: new Date(Date.now() - 7 * 86400000),
    feedback: 'Please add a risk analysis section and clarify the communication protocol between drones.',
  },
]

async function main() {
  console.log('Seeding database...')
  await db.user.deleteMany()
  await db.department.deleteMany()
  await db.content.deleteMany()
  await db.project.deleteMany()
  await db.galleryImage.deleteMany()
  await db.notification.deleteMany()
  await db.activity.deleteMany()
  await db.meeting.deleteMany()
  await db.calendarEvent.deleteMany()
  await db.comment.deleteMany()
  await db.testimonial.deleteMany()
  await db.conversation.deleteMany()
  await db.message.deleteMany()
  await db.follow.deleteMany()
  await db.submission.deleteMany()

  for (const d of departments) await db.department.create({ data: { ...d, id: d.slug } as any })
  for (const u of users) await db.user.create({ data: { ...u, password: u.password ? hashPassword(u.password) : u.password } })
  for (const c of contents) await db.content.create({ data: c })
  for (const p of projects) await db.project.create({ data: p })
  await linkProjectMembers(projects)
  for (const g of gallery) await db.galleryImage.create({ data: g })
  for (const n of notifications) await db.notification.create({ data: n })
  for (const a of activities) await db.activity.create({ data: a })
  for (const m of meetings) await db.meeting.create({ data: m })
  for (const ce of calendarEvents) await db.calendarEvent.create({ data: ce })
  for (const t of testimonials) await db.testimonial.create({ data: t })
  for (const c of conversations) await db.conversation.create({ data: c })
  for (const m of messages) await db.message.create({ data: m })
  for (const f of follows) await db.follow.create({ data: f })
  for (const s of submissions) await db.submission.create({ data: s })
  for (const c of contents.slice(0, 4)) {
    for (let j = 0; j < 3; j++) {
      const name = studentNames[j % studentNames.length]
      await db.comment.create({
        data: {
          contentId: c.id,
          authorName: name,
          authorAvatar: avatar(name),
          body: ['Great work on this!', 'Looking forward to the next update.', 'Can you share the dataset?'][j % 3],
        },
      })
    }
  }
  console.log('Seed complete.')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
