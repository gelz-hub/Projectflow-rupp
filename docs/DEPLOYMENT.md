# ProjectFlow — Deployment Guide

> Documents deployment **as the project is actually built today**, plus honest guidance for the platforms named in the original documentation request (Vercel, Firebase) even where they are **not currently used** — so this document doesn't silently imply infrastructure that doesn't exist. Cross-reference `SYSTEM_ARCHITECTURE.md` §11 (Deployment Architecture) for the underlying facts.

## 1. Local Setup

```bash
# Prerequisites: Bun (recommended, all package.json scripts assume it) — Node.js works for most commands too
git clone <repository-url>
cd Projectflow
bun install
```

See `ENVIRONMENT_SETUP.md` for the complete from-scratch walkthrough including first-run seeding.

## 2. Environment Variables

ProjectFlow reads exactly **one** environment variable, via a `.env` file at the project root (already git-ignored):

```
DATABASE_URL=file:../db/custom.db
```

This is a **relative path**, resolved relative to `prisma/schema.prisma`'s location (i.e. `prisma/../db/custom.db` = `db/custom.db` at the repo root). There are no other environment variables, no API keys, and no secrets required anywhere in the current codebase (see `SECURITY.md` §9).

**Common pitfall** (has actually happened in this project's history): if `DATABASE_URL` is ever set to an **absolute path from a different machine** (e.g. copied from a Linux dev container), Prisma commands will fail to find the database. Always use the relative form above, or a correct absolute path for the actual deployment host.

## 3. Database Setup

ProjectFlow uses **SQLite** (a single local file), not MySQL, not Postgres. See `DATABASE_GUIDE.md` for the full schema.

```bash
bun run db:generate    # generates the Prisma Client from prisma/schema.prisma
bun run db:push        # pushes the schema to db/custom.db (creates it if it doesn't exist)
bun run db:seed:production  # REAL DEPLOYMENT: master data + one real admin, no demo content
# bun run db:seed            # LOCAL DEV / DEMO ONLY: full demo dataset — do not run this in production
```

- **For a real deployment, use `db:seed:production`, not `db:seed`.** `db:seed` (`scripts/seed.ts`) creates the full demo dataset — 4 demo login accounts with publicly-documented passwords, sample projects/proposals/submissions — which is exactly right for local development and the FYP defense demo, but must never be run against a production database. `db:seed:production` (`scripts/seed-production.ts`) creates only the 8 real departments and one real Administrator account with a randomly-generated password printed once to the console.
- This project uses **`prisma db push`**, not `prisma migrate` — there is no migrations folder to apply. `db:migrate`/`db:reset` scripts exist in `package.json` but are not the established workflow for this project (see `PROJECTFLOW_RULES.md` §8).
- **Never run `prisma migrate reset`** (or any full-database wipe) without a human explicitly consenting to it in the moment — Prisma's own tooling refuses this for an AI agent by design, and that refusal should be respected.
- For a one-off correction to already-seeded data (rather than a full reseed), write a small script under `scripts/`, run it once, verify via the API, then delete it — this is the established pattern used for both the password-hashing migration and the project-supervisor-linkage fix documented in `worklog.md`.

## 4. Firebase Configuration

**Not applicable — Firebase is not used anywhere in this project.** There is no Firebase SDK dependency, no Firebase project, no Firebase Authentication, and no Firebase Storage/Firestore integration of any kind (confirmed by inspection of `package.json` and every file under `src/`). Authentication is entirely custom (see `SECURITY.md` §1); file storage is the local filesystem (`public/uploads/`, see `SYSTEM_ARCHITECTURE.md` §7). If Firebase integration is a genuine future requirement, it does not exist yet and would need to be built from scratch — see `DECISIONS.md` for why the project went with custom auth + local storage instead, and update this section once/if that changes.

## 5. Prisma

- **ORM**: Prisma 6 (`@prisma/client`, `prisma`).
- **Client generation**: `bun run db:generate` (usually runs automatically after `bun install` via Prisma's postinstall hook, but run it explicitly if the generated client seems stale).
- **Schema location**: `prisma/schema.prisma` — the single source of truth for all 15 models (see `DATABASE_GUIDE.md`).
- **Workflow**: schema-push (`db push`), not migration-based — see §3 above.
- **Studio**: `bunx prisma studio` (not wired into `package.json` scripts, but works out of the box) is the quickest way to browse `db/custom.db`'s contents visually during development.

## 6. GitHub

- This project **is** version-controlled with git (a repository with commit history exists on branch `main`) — earlier assessments in this project's history noting "no git repository" were checking a different working copy state; the actual project directory has git history.
- **Current commit message convention is not yet standardized** — recent commit history uses generated identifier-style messages rather than conventional-commit-style messages. See `CONTRIBUTING.md` for the recommended convention going forward.
- `.gitignore` already excludes `node_modules/`, `.next/`, `.env*`, `next-env.d.ts`, and log files — verify any new build artifact directories are added there before committing.
- **Before pushing**: run `bunx tsc --noEmit` and `bun run lint` (both must be clean) and, ideally, `bunx next build` to confirm a production build still succeeds — this project's `next.config.ts` deliberately does **not** suppress TypeScript build errors (see `DECISIONS.md`), so a real type error will fail CI/deployment builds loudly, which is the intended behavior.

## 7. Vercel Deployment

**Not currently configured, and would require changes before it would work correctly as-is.** ProjectFlow's persistence model — a single local SQLite file (`db/custom.db`) plus local-disk directories for uploads (`public/uploads/`) and generated documents (`download/`) — is fundamentally **incompatible with Vercel's serverless, ephemeral filesystem model**: each serverless function invocation may run on a different, short-lived instance with no shared or persistent disk, so writes to `db/custom.db` or `public/uploads/` would not reliably persist or be visible across requests.

To deploy on Vercel, the following would need to change first:
1. **Database**: migrate from SQLite to a networked database Vercel can reach (e.g. Postgres via Vercel Postgres, Neon, or Supabase) — update `datasource.provider` and `DATABASE_URL` in `prisma/schema.prisma`/`.env` accordingly (see `DATABASE_GUIDE.md` §6 for the migration path).
2. **File storage**: done. See "Uploaded files on Vercel" below.
3. **Document generation**: `GET /api/proposals/generate` writes to a local `download/` directory before streaming the file back — this would need to generate the document in memory or to a temp directory compatible with serverless execution, and its `execFileSync` child-process approach (up to a 45s `maxDuration`) should be checked against Vercel's function execution time limits for the chosen plan.
4. **`next.config.ts`'s `output: "standalone"`** is meant for a self-hosted Node process (see §8) — Vercel has its own build output format and does not require (and may not want) `output: "standalone"`; this would need to be reconsidered for a Vercel-specific build.

None of the above is implemented today. Treat "deploy to Vercel" as a real, scoped migration project, not a one-command deploy, until these are addressed.

### Uploaded files on Vercel
1. Create a **private** Vercel Blob store in the project and tick **Add a read-write token env var to this connection**. Vercel then sets `BLOB_READ_WRITE_TOKEN` for Production and Preview.
2. The project needs Node.js 22 or newer (Settings, Build and Deployment).
3. Deploy. Without the token, uploading answers that file storage is not connected.

A copy on a laptop with the same token uses the same store as the live site.

### Telegram on Vercel
1. Run `npx prisma migrate deploy` against the production database.
2. Set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET` and `APP_URL` in Vercel, then deploy. The two secrets are different long random texts of letters and numbers.
3. Run `node --env-file=.env scripts/telegram-webhook.mjs https://your-site` once with the same token and webhook secret.
4. `vercel.json` runs `/api/cron/daily` once a day, between 07:00 and 07:59 in Phnom Penh. The free plan allows one run a day and does not promise the exact minute. A failed run is not repeated, and the next one sends what is still new.

One bot can serve the live site or a laptop, not both. Make a second bot for testing.

## 8. Production Deployment (as actually built: self-hosted Node/Bun process)

This is what the project's own `package.json` scripts are built for:

```bash
bun run build
# -> next build
# -> copies .next/static into .next/standalone/.next/
# -> copies public/ into .next/standalone/

bun run start
# -> NODE_ENV=production bun .next/standalone/server.js
```

Requirements for this to work correctly:
- `output: "standalone"` in `next.config.ts` (already set) — produces a self-contained server bundle under `.next/standalone/`.
- **Persistent disk** at the deployment target for `db/custom.db`, `storage/` (uploaded files, unless `BLOB_READ_WRITE_TOKEN` is set), and `download/` — these must survive restarts/redeploys, or all seeded/created data and uploaded files are lost. A plain VM, a container with a mounted persistent volume, or any host that guarantees disk persistence across the process lifetime all work; a purely ephemeral/ serverless target does not (see §7).
- The `DATABASE_URL` env var must be set and correct for wherever `db/custom.db` actually lives relative to the running process.
- Port `3000` is the default (`next dev -p 3000` / the standalone server's default) — adjust via reverse proxy or the relevant Next.js env var if a different port is needed.

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Prisma commands fail with a "database does not exist" or connection error | `DATABASE_URL` is an absolute path from a different machine, or a wrong relative path | Set it to `file:../db/custom.db` (relative to `prisma/schema.prisma`) and re-run `bun run db:push` |
| A page/API route works in `next dev` but a fresh `next build` fails on unrelated files outside `src/` | `tsconfig.json`'s `include` sweeping in a scratch directory not meant to be part of the app | Confirm `mini-services` (the optional chat microservice) is listed in `tsconfig.json`'s `exclude` — don't re-enable `ignoreBuildErrors` in `next.config.ts` to paper over it. (The `examples/websocket` scratch directory this warning originally referred to was removed during the pre-production cleanup pass — see `worklog.md`.) |
| `next dev` seems to hang or a page never loads | A stale process is already bound to port 3000 (common after a prior crashed dev session) | Check `netstat`/`lsof` for the port, stop the stale process, and restart `bun run dev` |
| A newly-approved/deleted test row (project, submission, meeting) is still showing up | Browser-side stale fetch — `useFetch` has no cache invalidation across unrelated components | Trigger the view's own `refetch()` (usually automatic after a mutation) or reload the page |
| Password login fails for a seeded account that used to work | The account's password is still in the old plaintext format from before the hashing migration (only relevant if working from a very old copy of `db/custom.db`) | Re-run the current `scripts/seed.ts` against a fresh database, or hash the existing row manually with `hashPassword()` from `src/lib/password.ts` |
| `bun run build` succeeds but `bun run start` can't find `server.js` | The build's copy step (`cp -r .next/static ...`, `cp -r public ...`) didn't complete, often because `bun run build` was interrupted | Re-run `bun run build` to completion before `bun run start` |
| Uploaded chat files/generated proposals disappear after a redeploy | Deployment target has an ephemeral filesystem (see §7) | Use a host with persistent disk, or migrate file storage to an external service before deploying there |
