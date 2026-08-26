/**
 * Minimal production seed — master data only, no demo/sample content.
 *
 * Unlike scripts/seed.ts (full demo dataset: 3 demo login accounts, 8 faculty
 * accounts, ~24 students, projects, proposals, submissions, meetings,
 * notifications, gallery, news, testimonials — used for local dev and the
 * FYP defense demo), this script seeds ONLY what a real deployment needs on
 * day one:
 *   - The 8 real RUPP departments/faculties (master data, not demo content)
 *   - One real Administrator account
 *
 * Run once against a fresh database: `bun run scripts/seed-production.ts`
 * Safe to re-run — every write is an upsert.
 */

import { randomBytes } from 'crypto'
import { db } from '../src/lib/db'
import { hashPassword } from '../src/lib/password'

const cover = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&h=900&q=80`

const departments = [
  { name: 'IT Engineering', slug: 'ite', coverImage: cover('1517694712202-14dd9538aa97'), description: 'Department of IT Engineering (ITE) — software engineering, networks, AI, and cybersecurity for Cambodia\'s digital future.', mission: 'To cultivate highly-qualified IT engineers who drive innovation and digital transformation in Cambodia and beyond.', studentCount: 0, projectCount: 0, publicationCount: 0 },
  { name: 'Institute for International Studies and Public Policy', slug: 'iispp', coverImage: cover('1454165804606-c3d57bc86b40'), description: 'IISPP — international relations, public policy, diplomacy, and global affairs research.', mission: 'To advance knowledge and policy solutions for Cambodia\'s engagement with the international community.', studentCount: 0, projectCount: 0, publicationCount: 0 },
  { name: 'Institute of Foreign Languages', slug: 'ifl', coverImage: cover('1503676260728-1c00da094a0b'), description: 'IFL — language education, linguistics, translation studies, and cross-cultural communication.', mission: 'To foster multilingual competence and intercultural understanding across the region.', studentCount: 0, projectCount: 0, publicationCount: 0 },
  { name: 'Faculty of Science', slug: 'fos', coverImage: cover('1532187863486-abf9dbbb1b0f'), description: 'FOS — mathematics, physics, chemistry, biology, and environmental science.', mission: 'To advance scientific knowledge and discovery for the benefit of society.', studentCount: 0, projectCount: 0, publicationCount: 0 },
  { name: 'Faculty of Engineering', slug: 'foe', coverImage: cover('1581092160562-40aa08e78837'), description: 'FOE — civil, mechanical, electrical, and industrial engineering disciplines.', mission: 'To produce engineers who build resilient, sustainable infrastructure for Cambodia.', studentCount: 0, projectCount: 0, publicationCount: 0 },
  { name: 'Faculty of Development Studies', slug: 'fds', coverImage: cover('1497486751825-1233686d5d80'), description: 'FDS — development economics, rural development, and social policy research.', mission: 'To generate knowledge that supports equitable and sustainable development.', studentCount: 0, projectCount: 0, publicationCount: 0 },
  { name: 'Faculty of Education', slug: 'foed', coverImage: cover('1503676260728-1c00da094a0b'), description: 'Teacher training, educational leadership, curriculum studies, and pedagogy.', mission: 'To shape the next generation of educators and education leaders in Cambodia.', studentCount: 0, projectCount: 0, publicationCount: 0 },
  { name: 'Faculty of Social Science and Humanities', slug: 'fssh', coverImage: cover('1521587760476-6c12a4b040da'), description: 'FSSH — history, philosophy, sociology, psychology, and cultural studies.', mission: 'To deepen understanding of human society, culture, and thought in Cambodia and Southeast Asia.', studentCount: 0, projectCount: 0, publicationCount: 0 },
]

async function main() {
  console.log('Seeding master data (departments)...')
  for (const d of departments) {
    await db.department.upsert({
      where: { slug: d.slug },
      update: {},
      create: { ...d, id: d.slug },
    })
  }
  console.log(`  ${departments.length} departments ready.`)

  const adminEmail = 'admin@rupp.edu.kh'
  const existingAdmin = await db.user.findUnique({ where: { email: adminEmail } })

  if (existingAdmin) {
    console.log(`Admin account already exists (${adminEmail}) — leaving it untouched.`)
  } else {
    // A random one-time password, printed once below — not a known/documented
    // demo credential. Log in immediately and change it via Settings.
    const generatedPassword = randomBytes(9).toString('base64url')
    await db.user.create({
      data: {
        name: 'RUPP Administrator',
        email: adminEmail,
        password: hashPassword(generatedPassword),
        avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent('RUPP Administrator')}&radius=50`,
        role: 'ADMIN',
        title: 'System Administrator',
        departmentId: 'ite',
      },
    })
    console.log('Admin account created:')
    console.log(`  Email:    ${adminEmail}`)
    console.log(`  Password: ${generatedPassword}`)
    console.log('  Save this password now — it is not stored anywhere else. Change it via Settings after first login.')
  }

  console.log('Production seed complete. No demo users, projects, proposals, or submissions were created.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
