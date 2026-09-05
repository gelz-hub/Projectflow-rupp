// One-off data migration: copies every row from the old SQLite database
// (prisma/custom.db, read via the temporary client generated from
// prisma/schema.sqlite.prisma) into the new Neon PostgreSQL database (written
// via the app's normal @prisma/client, generated from prisma/schema.prisma).
//
// Uses two real Prisma Clients — one per provider — instead of hand-parsing
// raw SQLite rows, so Date/Boolean/Int values are marshalled correctly by
// Prisma on both ends. IDs are copied as-is, so all relationships (e.g.
// Proposal <-> ProposalReview) stay intact.
//
// Safe to re-run: inserts use skipDuplicates, so already-migrated rows are
// left untouched.
//
// Usage:
//   bun run scripts/migrate-sqlite-to-neon.ts

import { PrismaClient as SqliteClient } from '../generated/sqlite-client'
import { PrismaClient as PostgresClient } from '@prisma/client'

const sqlite = new SqliteClient()
const postgres = new PostgresClient()

// Parents before children: Proposal must exist before ProposalReview
// (ProposalReview.proposalId -> Proposal.id).
const TABLES = [
  'department',
  'user',
  'content',
  'project',
  'galleryImage',
  'notification',
  'activity',
  'meeting',
  'calendarEvent',
  'comment',
  'testimonial',
  'conversation',
  'message',
  'follow',
  'submission',
  'proposal',
  'proposalReview',
] as const

async function migrateTable(name: (typeof TABLES)[number]) {
  const sqliteModel = (sqlite as any)[name]
  const postgresModel = (postgres as any)[name]

  const rows = await sqliteModel.findMany()
  if (rows.length === 0) {
    console.log(`  ${name}: 0 rows (skipped)`)
    return { name, source: 0, inserted: 0 }
  }

  const result = await postgresModel.createMany({ data: rows, skipDuplicates: true })
  const destCount = await postgresModel.count()
  console.log(`  ${name}: ${rows.length} in SQLite -> ${result.count} inserted (${destCount} now in Neon)`)
  return { name, source: rows.length, inserted: result.count }
}

async function main() {
  console.log('Migrating data from prisma/custom.db (SQLite) to Neon (PostgreSQL)...\n')

  const summary: { name: string; source: number; inserted: number }[] = []
  for (const table of TABLES) {
    summary.push(await migrateTable(table))
  }

  console.log('\nDone. Row counts:')
  console.table(summary)

  const mismatches = summary.filter((s) => s.source !== s.inserted)
  if (mismatches.length > 0) {
    console.warn(
      '\nNote: some tables show source != inserted. On a first run this should ' +
        'only happen if rows with the same id already existed in Neon; re-run ' +
        'is safe and idempotent (skipDuplicates).',
    )
  }
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async () => {
    await sqlite.$disconnect()
    await postgres.$disconnect()
  })
