// Cross-platform replacement for the `cp -r` calls in the build script.
// `next build` with output:'standalone' emits .next/standalone/ but does NOT
// copy static assets or public/ into it, and does not bundle prisma/ or the
// generator script. This does all of that with Node's own fs so it works on
// Windows, macOS and Linux identically.
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const standalone = join(root, '.next', 'standalone')

if (!existsSync(standalone)) {
  console.error('[postbuild] .next/standalone not found — did `next build` run with output:"standalone"?')
  process.exit(1)
}

const copies = [
  ['.next/static', '.next/standalone/.next/static'],
  ['public', '.next/standalone/public'],
  ['prisma', '.next/standalone/prisma'],
  ['scripts/generate-proposal.js', '.next/standalone/scripts/generate-proposal.js'],
  ['db', '.next/standalone/db'],
]

for (const [from, to] of copies) {
  const src = join(root, from)
  const dest = join(root, to)
  if (!existsSync(src)) {
    console.warn(`[postbuild] skip (missing): ${from}`)
    continue
  }
  mkdirSync(join(dest, '..'), { recursive: true })
  cpSync(src, dest, { recursive: true })
  console.log(`[postbuild] copied ${from} -> ${to}`)
}

console.log('[postbuild] done. Run the server from .next/standalone with an absolute DATABASE_URL.')
