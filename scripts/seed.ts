 
import { db } from '../src/lib/db'

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`

const avatar = (seed: string) =>
  `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed)}&radius=50`

const cover = (q: string) => img(q, 1600, 900)

const departments = [
  { name: 'Computer Science', slug: 'computer-science', coverImage: cover('1517694712202-14dd9538aa97'), description: 'Pioneering research in AI, systems, and human-computer interaction.', mission: 'To advance computing knowledge and educate the next generation of innovators.', studentCount: 1240, projectCount: 86, publicationCount: 312 },
  { name: 'Electrical Engineering', slug: 'electrical-engineering', coverImage: cover('1581092160562-40aa08e78837'), description: 'Power systems, electronics, signals and embedded intelligence.', mission: 'Empowering engineers to build resilient and sustainable technology.', studentCount: 980, projectCount: 64, publicationCount: 245 },
  { name: 'Mechanical Engineering', slug: 'mechanical-engineering', coverImage: cover('1581092918056-0c4c3acd3789'), description: 'From advanced robotics to thermal-fluid sciences.', mission: 'Designing the machines and systems of tomorrow.', studentCount: 1120, projectCount: 72, publicationCount: 198 },
  { name: 'Biotechnology', slug: 'biotechnology', coverImage: cover('1532187863486-abf9dbbb1b0f'), description: 'Genomics, bioinformatics, and translational medicine.', mission: 'Improving lives through biological innovation.', studentCount: 640, projectCount: 48, publicationCount: 167 },
  { name: 'Architecture', slug: 'architecture', coverImage: cover('1564013799919-ab600027ffc6'), description: 'Sustainable design, urban planning, and digital fabrication.', mission: 'Shaping environments that elevate human experience.', studentCount: 520, projectCount: 38, publicationCount: 89 },
  { name: 'Business', slug: 'business', coverImage: cover('1454165804606-c3d57bc86b40'), description: 'Strategy, finance, entrepreneurship, and analytics.', mission: 'Developing leaders who create economic and social value.', studentCount: 1480, projectCount: 54, publicationCount: 142 },
]

const facultyNames = ['Dr. Sarah Chen', 'Prof. Marcus Lin', 'Dr. Elena Rodriguez', 'Prof. James Okoro', 'Dr. Yuki Tanaka', 'Prof. Amira Hassan', 'Dr. Liam Bennett', 'Prof. Sofia Conti']
const studentNames = ['Alex Morgan', 'Priya Sharma', 'Diego Ramirez', 'Mei Lin', 'Omar Khalil', 'Emma Wilson', 'Hiroshi Sato', 'Aisha Mohamed', 'Lucas Müller', 'Sofia Petrova', 'Noah Cohen', 'Isabella Rossi', 'Kenji Watanabe', 'Fatima Al-Zahra', 'Ethan Park']

const users: any[] = []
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
  '1523050854058-8df90110c9f1',
  '1540575467063-178a50c2df87',
  '1532094349884-543bc11b234d',
  '1503676260728-1c00da094a0b',
  '1517048676732-d65bc937f952',
  '1561070791-2526d30994b5',
  '1524178232363-1fbf6f419005',
  '1551434678-e076c223a692',
]
const contentTitles: [string, string, string][] = [
  ['University Launches New AI Research Lab', 'NEWS', 'A state-of-the-art facility dedicated to foundational AI research opened its doors today.'],
  ['Spring 2025 Scholarship Applications Now Open', 'ANNOUNCEMENT', 'Applications for merit and need-based scholarships are now being accepted.'],
  ['Annual TechFest 2025 — Three Days of Innovation', 'EVENT', 'Join us for talks, hackathons, and demos from leading industry pioneers.'],
  ['Breakthrough in Quantum Error Correction Published', 'RESEARCH', 'Our quantum computing group demonstrates a new approach to fault tolerance.'],
  ['Fulbright Scholarship — Eligibility & Application Workshop', 'SCHOLARSHIP', 'Learn how to craft a competitive Fulbright application.'],
  ['Distinguished Lecture: The Future of Distributed Systems', 'SEMINAR', 'Prof. Marcus Lin explores the next decade of cloud-native architectures.'],
  ['Hands-on Workshop: Building LLM-powered Applications', 'WORKSHOP', 'A practical session on RAG, fine-tuning, and production deployment.'],
  ['Academic Calendar 2025–2026 Released', 'ACADEMIC_CALENDAR', 'Plan ahead — key dates for registration, exams, and breaks are now available.'],
  ['National Hackathon: Code for Climate', 'COMPETITION', 'A 48-hour hackathon challenging students to build climate-tech solutions.'],
  ['New Cybersecurity Center Partners with Industry Leaders', 'NEWS', 'The center will host joint research and a new master track starting fall.'],
  ['Library Extended Hours During Finals Week', 'ANNOUNCEMENT', 'All campus libraries will operate 24/7 from December 9 through December 20.'],
  ['Career Fair — Spring 2025', 'EVENT', 'Connect with 120+ employers across tech, finance, biotech, and engineering.'],
  ['Novel Battery Chemistry Developed in MechE Lab', 'RESEARCH', 'A safer, cheaper alternative to lithium-ion moves closer to commercialization.'],
  ['Gates Millennium Scholarship Information Session', 'SCHOLARSHIP', 'Discover pathways to fully-funded graduate study for underrepresented students.'],
  ['Bioinformatics Seminar: Single-cell Genomics', 'SEMINAR', 'Dr. Elena Rodriguez shares methods for analyzing large-scale single-cell data.'],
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
  const members = studentNames.slice(i * 2, i * 2 + 3).map((n) => ({ name: n, avatar: avatar(n) }))
  projects.push({
    id: `p-${i}`,
    title,
    description: 'A research project pushing the boundaries of the field through interdisciplinary collaboration.',
    coverImage: cover(['1518770660439-4636190af475', '1518709268805-4e9042af2176', '1531297484001-80022131f5a1', '1451187580459-43490279c0fa', '1581091226825-a6a2a5aee158', '1517245386807-bb43f82c33c4', '1485827404703-89b55fcc595e', '1639762681485-074b5f9389e8', '1551288049-bebda4e38f71', '1576091160550-2173dba999ef'][i % 10]),
    status: projectStatuses[i % 4],
    progress: [25, 45, 60, 78, 90, 100, 35, 55, 70, 88, 42, 65][i % 12],
    deadline: new Date(Date.now() + (i + 1) * 5 * 86400000),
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
  ['1523050854058-8df90110c9f1', 'Campus Library Aerial'],
  ['1562774053-701939374585', 'Spring Graduation Ceremony'],
  ['1540575467063-178a50c2df87', 'TechFest Main Stage'],
  ['1532094349884-543bc11b234d', 'Robotics Laboratory'],
  ['1504384308090-c894fdcc538d', 'Hackathon 2024'],
  ['1581092580497-e0d23cbdf1dc', 'Smart Classroom'],
  ['1518770660439-4636190af475', 'Workshop on AI'],
  ['1532187863486-abf9dbbb1b0f', 'Bio Research Lab'],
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
const gallery: any[] = galleryPhotos.map(([id, title], i) => ({
  id: `g-${i}`,
  title,
  url: img(id, 1200, 900),
  thumbnail: img(id, 600, 450),
  category: galleryCats[i % galleryCats.length],
  description: `${title} — captured during the 2024 academic year.`,
  author: facultyNames[i % facultyNames.length],
  width: 1200,
  height: [600, 900, 750, 800][i % 4],
}))

const notifications: any[] = []
const notifTemplates: [string, string, string, string][] = [
  ['Sarah Chen', 'approved your weekly report', 'APPROVAL', 'IMPORTANT'],
  ['Marcus Lin', 'mentioned you in the Quantum project', 'MENTION', 'URGENT'],
  ['System', 'Project deadline approaching in 2 days', 'DEADLINE', 'URGENT'],
  ['Elena Rodriguez', 'commented on your submission', 'COMMENT', 'NORMAL'],
  ['James Okoro', 'assigned you a new task', 'ASSIGNMENT', 'IMPORTANT'],
  ['System', 'Your defense has been scheduled', 'SYSTEM', 'NORMAL'],
  ['Liam Bennett', 'uploaded a new file to Shared Docs', 'SYSTEM', 'NORMAL'],
  ['Sofia Conti', 'rejected the proposal draft', 'SYSTEM', 'URGENT'],
]
notifTemplates.forEach(([name, msg, type, prio], i) => {
  notifications.push({
    id: `n-${i}`,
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
  const participants = [facultyNames[i % facultyNames.length], ...studentNames.slice(i, i + 3)].map((n) => ({ name: n, avatar: avatar(n), rsvp: ['YES', 'MAYBE', 'NO', 'YES'][i % 4] }))
  meetings.push({
    id: `m-${i}`,
    title,
    description: 'A working session to align on next steps and unblock any open items.',
    coverImage: cover(['1517245386807-bb43f82c33c4', '1497215728101-856f4ea42174', '1524178232363-1fbf6f419005'][i % 3]),
    date: new Date(Date.now() + i * 86400000 + 32400000),
    duration: 60,
    location: i % 2 ? 'Engineering Hall B204' : 'Online',
    isOnline: i % 2 === 0,
    meetingLink: i % 2 === 0 ? 'https://meet.example.com/abc-defg-hij' : null,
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
    recordingLink: i > 2 ? 'https://recordings.example.com/m' + i : null,
    status: 'SCHEDULED',
  })
})

const calendarEvents: any[] = []
const calTypes = ['SUPERVISOR_MEETING', 'PROJECT_DEADLINE', 'DEFENSE', 'SEMINAR', 'WORKSHOP', 'SUBMISSION_DEADLINE', 'UNIVERSITY_EVENT', 'ACADEMIC_HOLIDAY']
const calColors = ['emerald', 'amber', 'rose', 'violet', 'cyan', 'orange', 'pink', 'slate']
for (let i = 0; i < 18; i++) {
  const dayOffset = (i % 28) - 7
  const start = new Date(Date.now() + dayOffset * 86400000 + 32400000)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  calendarEvents.push({
    id: `ce-${i}`,
    title: ['Supervisor Sync', 'Project Deadline', 'Thesis Defense', 'AI Seminar', 'Workshop: Rust', 'Submission: Weekly Report', 'TechFest 2025', 'Reading Week'][i % 8],
    description: 'Scheduled event on the university calendar.',
    type: calTypes[i % calTypes.length],
    start,
    end,
    location: ['Engineering Hall', 'Main Auditorium', 'Innovation Lab', 'Online'][i % 4],
    color: calColors[i % calColors.length],
  })
}

const testimonials = [
  { quote: 'UniCollab completely transformed how our department collaborates. It feels like a product from a top-tier SaaS company.', author: 'Dr. Sarah Chen', role: 'Associate Professor, CS', avatar: avatar('Dr. Sarah Chen') },
  { quote: 'I finally have one place for my projects, deadlines, and research. The dashboard is gorgeous.', author: 'Alex Morgan', role: 'Senior, Computer Science', avatar: avatar('Alex Morgan') },
  { quote: 'Adoption across 8 departments took less than a month. The team workspace is exceptional.', author: 'Prof. James Okoro', role: 'Dean of Engineering', avatar: avatar('Prof. James Okoro') },
  { quote: 'Best university platform I have used in 20 years of teaching.', author: 'Dr. Elena Rodriguez', role: 'Professor, Biotechnology', avatar: avatar('Dr. Elena Rodriguez') },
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

  for (const d of departments) await db.department.create({ data: { ...d, id: d.slug } as any })
  for (const u of users) await db.user.create({ data: u })
  for (const c of contents) await db.content.create({ data: c })
  for (const p of projects) await db.project.create({ data: p })
  for (const g of gallery) await db.galleryImage.create({ data: g })
  for (const n of notifications) await db.notification.create({ data: n })
  for (const a of activities) await db.activity.create({ data: a })
  for (const m of meetings) await db.meeting.create({ data: m })
  for (const ce of calendarEvents) await db.calendarEvent.create({ data: ce })
  for (const t of testimonials) await db.testimonial.create({ data: t })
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
