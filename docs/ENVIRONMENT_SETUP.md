# ProjectFlow — Environment Setup (From Scratch)

> A complete walkthrough for setting up ProjectFlow on a new machine, from an empty clone to a running app with demo data. If any step fails, check `DEPLOYMENT.md` §9 Troubleshooting.

## 1. Prerequisites

| Requirement | Notes |
|---|---|
| **Bun** | The project's `package.json` scripts (`dev`, `build`, `start`) assume Bun. Install from [bun.sh](https://bun.sh). |
| **Node.js** (fallback) | Most individual commands (`next dev`, `prisma` CLI) also work under plain Node if Bun isn't available, but `bun install`/`bun run` is the tested path. |
| **Git** | For cloning and version control. |
| A terminal with internet access | For `bun install` (downloads packages) and for a few features that call external APIs at runtime (weather, Unsplash images, Dicebear avatars) — the app degrades gracefully if these are unreachable, but initial dependency install needs network access. |

No database server, no Docker, no Firebase CLI, and no cloud account of any kind is required — everything runs locally against a SQLite file.

## 2. Clone the Repository

```bash
git clone <repository-url>
cd Projectflow
```

## 3. Install Dependencies

```bash
bun install
```

This installs all packages listed in `package.json` (see `PROJECTFLOW_CONTEXT.md` §10 for the full tech stack) and should also trigger Prisma's client-generation postinstall step.

## 4. Configure Environment Variables

Create (or verify) a `.env` file at the project root:

```
DATABASE_URL=file:../db/custom.db
SESSION_SECRET=
```

`DATABASE_URL`'s path is relative to `prisma/schema.prisma`'s location — do not change it to an absolute path unless you specifically know the deployment target's directory layout, and never copy an absolute path from a different machine (this has caused real setup failures in this project's history).

`SESSION_SECRET` signs the login session's JWT (`src/lib/session.ts`). If left blank, the app falls back to a hardcoded insecure dev default — fine for local development, but **must** be set to a real random string (e.g. `openssl rand -base64 32`) before deploying anywhere shared or production. See `SECURITY.md` §9.

### Firebase (scaffolding only — not yet used by any feature)

The `firebase` and `firebase-admin` packages are installed and `src/lib/firebase.ts` (client SDK) / `src/lib/firebase-admin.ts` (server SDK) exist as initialization scaffolding for a planned future migration (Auth, Firestore, and/or Storage). **Nothing in the app currently calls either file** — the existing custom auth (`src/lib/password.ts`) and Prisma/SQLite database are still the only things actually wired up. If/when a Firebase-backed feature is built, populate these in `.env`:

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

The `NEXT_PUBLIC_*` values come from a Firebase project's Web App config (Firebase Console → Project Settings → General → Your apps). The three non-public `FIREBASE_*` values come from a service account key (Project Settings → Service Accounts → Generate new private key) — `FIREBASE_PRIVATE_KEY` must keep its literal `\n` sequences (the admin SDK unescapes them at runtime). Never commit real values for these — `.env` is already gitignored.

### Telegram (optional)
1. Make a bot with @BotFather in Telegram and put its token in `.env` after `TELEGRAM_BOT_TOKEN=`. Never share or commit it.
2. Start the app again. On a computer the app asks Telegram for new messages itself and runs the daily job every hour, so no public address is needed.
3. Sign in, open Settings, type your password under Telegram and press **Connect Telegram**.

### Online file storage (optional on a computer)
Uploaded files are kept in `storage/` until `BLOB_READ_WRITE_TOKEN` is set in `.env`. The token is in the Vercel project, under Settings, Environment Variables. Start the app again after adding it. It is the same store the live site uses, so test files end up there too. Files uploaded before the change stay in `storage/` and stop opening.

## 5. Generate the Prisma Client

```bash
bun run db:generate
```

Regenerates the typed Prisma Client in `node_modules/@prisma/client` from `prisma/schema.prisma`. Re-run this any time the schema changes.

## 6. Create / Sync the Database

```bash
bun run db:push
```

This creates `db/custom.db` (if it doesn't already exist) and applies the current schema to it. ProjectFlow uses Prisma's **schema-push** workflow, not `prisma migrate` — there is no migrations folder (see `PROJECTFLOW_RULES.md` §8 and `DATABASE_GUIDE.md` §1).

## 7. Seed Data

Two seed scripts exist, for two different purposes — pick one, not both:

```bash
bun run db:seed              # scripts/seed.ts — full demo dataset (local dev / defense demo)
bun run db:seed:production   # scripts/seed-production.ts — master data only (real deployment)
```

**`db:seed`** populates the database with realistic demo data for a single Cambodian university (RUPP): 8 departments, 3 login-capable demo accounts (one per role — Student/Supervisor/Admin) plus additional faculty/student directory rows, ~12 projects, proposals, meetings, calendar events, news/content, gallery images, notifications, activities, follows, and submissions. **Only run this against a fresh/empty database** — running it again on an already-seeded database will attempt to re-insert rows with fixed ids and likely fail on unique-constraint conflicts. If you need to re-seed, either start from a fresh `db/custom.db` or write a targeted correction script instead (see `PROJECTFLOW_RULES.md` §12/§19).

**`db:seed:production`** is for an actual deployment: it creates only the 8 real departments (as master data, zeroed stats) and one real Administrator account (a random one-time password is printed once to the console — save it and change it via Settings after first login). No demo students, projects, proposals, or submissions are created. Safe to re-run — every write is an upsert/existence-checked.

## 8. Run the Development Server

```bash
bun run dev
```

Starts `next dev -p 3000` (Turbopack). Visit **http://localhost:3000**.

## 9. Log In

Use any of the three seeded demo accounts (see `TESTING_GUIDE.md` for the full list and what to test with each):

| Role | Email | Password |
|---|---|---|
| Student | `student@rupp.edu.kh` | `student123` |
| Supervisor | `supervisor@rupp.edu.kh` | `supervisor123` |
| Admin | `admin@rupp.edu.kh` | `admin123` |

## 10. Verify the Setup

```bash
bunx tsc --noEmit   # should be clean
bun run lint         # should be clean
```

If both pass and you can log in and see real seeded data on the Dashboard, setup is complete.

## 11. (Optional) Real-Time Chat Mini-Service

Messaging works fully over plain HTTP without this — it's an optional enhancement for live-updating chat. If you want it running:

```bash
cd mini-services/chat-service
bun install
bun run dev    # listens on port 3001
```

The main app's `socket.io-client` (`src/lib/socket.ts`) automatically connects to it if it's running and falls back to HTTP polling if it isn't — no configuration needed either way.

## 12. (Optional) Building for Production Locally

```bash
bun run build   # next build, then copies static assets into the standalone output
bun run start   # runs the standalone server with NODE_ENV=production
```

See `DEPLOYMENT.md` for what's required to actually deploy this somewhere persistent, and why a purely serverless/ephemeral target (like Vercel, unmodified) won't work with this project's current SQLite + local-disk-file architecture.

## Common First-Run Problems

See `DEPLOYMENT.md` §9 Troubleshooting for the full table. The two most likely to hit on a fresh setup:
1. **Wrong `DATABASE_URL`** — must be `file:../db/custom.db` (relative to `prisma/schema.prisma`), not an absolute path.
2. **Re-running the seed script on a non-empty database** — will fail on unique constraints; start from a fresh `db/custom.db` instead.
