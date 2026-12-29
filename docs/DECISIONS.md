# ProjectFlow — Architectural Decisions

> Records the significant technical decisions behind ProjectFlow, inferred from what was actually built (this project has no separate ADR log from its original development, so these are reconstructed from the codebase's real structure and cross-checked against `worklog.md`). Where the original request for this document assumed a technology that isn't actually used (MySQL, Firebase Authentication, Firebase Storage), that's recorded honestly below as "not used, here's what was used instead and why" rather than invented.

## Why Next.js

Next.js 16 (App Router) was chosen to co-locate the frontend and API in a single deployable unit — `src/app/api/**` Route Handlers sit in the same project as the UI, so there's one `bun install`, one dev server, one build, and one deploy target for the whole application. For a university final-year project built and demoed by a small team on a tight timeline, this significantly reduces operational surface area compared to a separate frontend/backend deployment. React 19 + the App Router also gave access to modern primitives (Server/Client component split, though this project uses almost exclusively Client Components — see `SYSTEM_ARCHITECTURE.md` §2) and Turbopack for fast dev iteration.

**Tradeoff accepted**: the app doesn't actually use Next.js's file-based page routing or server components in any meaningful way — it's built as a single-page client app (`src/app/page.tsx` renders one of ~25 views based on Zustand state, not URL routes). This means some of Next.js's own advantages (automatic code-splitting per route, server-rendered pages, URL-shareable deep links into a specific view) aren't realized. This was an implicit tradeoff of prioritizing simplicity/speed of building a role-based dashboard app over adopting Next.js's routing model fully.

## Why SQLite (not MySQL)

The original documentation request assumed MySQL; the actual database is **SQLite**, a single local file (`db/custom.db`) accessed through Prisma. The reasoning, inferred from the project's scale and constraints:

- **Zero external infrastructure.** No database server to install, configure, or keep running — `bun run db:push` against a local file is enough to get a fully working database. For a coursework project that needs to be cloned and run by graders/reviewers with minimal setup friction, this matters a great deal more than it would for a long-lived production service.
- **Sufficient for the actual data volume.** The seed data models a single university with a few dozen users, projects, and messages — well within SQLite's comfortable operating range.
- **Tradeoff accepted**: SQLite is single-writer and doesn't scale to high write concurrency or multi-instance deployment the way a networked database would, and it's incompatible with serverless/ephemeral hosting targets like unmodified Vercel (see `DEPLOYMENT.md` §7). This is explicitly documented as a scaling limitation in `SYSTEM_ARCHITECTURE.md` §15 and `PROJECTFLOW_ROADMAP.md`, not something to silently work around — if real multi-user production deployment is ever pursued, migrating to Postgres/MySQL is the documented path (`DATABASE_GUIDE.md` §6).

## Why Custom Authentication (not Firebase Authentication)

The original documentation request assumed Firebase Authentication; the actual implementation is a **custom, from-scratch credential check** (`POST /api/auth/login`, scrypt password hashing via Node's built-in `crypto` — see `SECURITY.md` §1, §3). Firebase Authentication is not used anywhere in this codebase, and no Firebase SDK is even a dependency.

Reasoning: building a custom login endpoint that hashes and checks a password against a local `User` table requires no external account, no API keys, and no network dependency on a third-party auth provider — consistent with the "zero external infrastructure" preference visible throughout this project's stack choices. It also meant the three fixed role types (`STUDENT`/`SUPERVISOR`/`ADMIN`) could be modeled directly as a plain column on the existing `User` table rather than mapped from an external identity provider's claims.

**`next-auth` is present in `package.json` but was never wired up** — it appears to have been scaffolded as an initial intention and then bypassed in favor of the simpler custom endpoint, without the unused dependency being removed. This is flagged as technical debt (`PROJECTFLOW_ROADMAP.md` #3), not a deliberate two-system design.

**Tradeoff accepted**: no session/token issuance exists at all (see `SECURITY.md` §4) — this is the most significant security gap in the project, and it's the direct cost of not adopting a ready-made auth solution (Firebase Auth, NextAuth, or otherwise) that would have provided session management "for free." If this project moves toward real deployment, adopting a real auth provider (Firebase Auth, NextAuth properly configured, or a custom JWT/session layer) is the top recommended next step (see `PROJECTFLOW_ROADMAP.md` "Next Priorities").

## Why Local Disk Storage (not Firebase Storage)

> **Changed 2026-12-29**: uploaded files go to a private Vercel Blob store when `BLOB_READ_WRITE_TOKEN` is set, because Vercel keeps no local files. The text below is the original decision.

The original documentation request assumed Firebase Storage; the actual implementation stores uploaded chat attachments as plain files under `public/uploads/` (`POST /api/upload`, see `SYSTEM_ARCHITECTURE.md` §7) and generated proposal documents under `download/`. No Firebase Storage, S3, or any other object-storage service is used.

Reasoning: consistent with the SQLite/custom-auth choices — local disk storage requires no external account, no billing setup, and no additional SDK, and is sufficient for a single-instance demo deployment. Files are stored with server-generated UUID filenames (never trusting the client's original filename) with an extension allowlist and a 50MB size cap (see `SECURITY.md` §10).

**Tradeoff accepted**: this doesn't survive a redeploy on any ephemeral-filesystem hosting target (see `DEPLOYMENT.md` §7), and there's no CDN, no image optimization pipeline, and no per-user storage quota. Migrating to a real object storage service (Firebase Storage, S3, or similar) is the documented path if the app is ever deployed somewhere without persistent local disk.

## Why the Current UI Design

The visual design combines a modern OKLCH-based color system (see `DESIGN_SYSTEM.md` §1.1) with shadcn/ui component primitives over Radix UI, and Tailwind CSS v4 for styling. Reasoning:
- **shadcn/ui + Radix** gives accessible, well-tested interactive primitives (dialogs, dropdowns, tooltips) without hand-rolling ARIA behavior from scratch — a meaningful accessibility win for a project built by a small team.
- **OKLCH color space** was chosen for the main app theme because it produces more perceptually uniform color scales than RGB/HSL, making it easier to derive consistent light/dark variants (visible in `globals.css`'s parallel `:root`/`.dark` OKLCH blocks) — a deliberate, somewhat more sophisticated choice than the simpler hex-based palette used on the marketing/landing pages (see below).
- **A separate, hex-based marketing theme** (`--saas-*` tokens) exists specifically for the public-facing landing/features/events/FAQ pages, distinct from the OKLCH app theme used everywhere behind login. This split suggests the marketing surface was designed to read as a more conventional, high-contrast SaaS-marketing aesthetic (deliberately "sells the product"), separate from the calmer, more muted in-app working environment — a common and reasonable pattern, not an inconsistency to unify.
- **Framer Motion** for animation gives declarative, interruptible transitions (page fades, card hover lifts, modal open/close) with an established timing system documented directly in `globals.css`'s "ANIMATION PHILOSOPHY" comment block (see `DESIGN_SYSTEM.md` §16) — evidence that motion timing was a deliberate design decision, not ad hoc per-component guesswork.

## Why Student / Supervisor / Admin Roles

The three-role model mirrors the real structure of a university final-year-project process: a **student** does the work and reports progress, a **supervisor** (faculty member assigned to mentor/evaluate that student) reviews and approves that progress, and an **administrator** manages the platform/institution level (users, faculties, content) rather than any individual project. This maps directly onto RUPP's real academic supervision structure rather than being an arbitrary RBAC scheme.

A fourth database-level role, `FACULTY`, exists but is deliberately **not** a login-capable role (rejected with 403 at the login endpoint) — it represents faculty members who appear as directory data and as resolvable project-supervisor targets, but who are not necessarily also acting as a project's assigned reviewer in the `SUPERVISOR` sense. This distinction (a person can be "faculty" in the department directory without being someone's active project supervisor) reflects a real nuance in how universities structure academic staff vs. active project supervision assignments.

**Tradeoff accepted**: because authorization is entirely client-side (see `SECURITY.md` §2), these three roles are currently a **UI/navigation concept**, not an enforced security boundary — any client can call any API action regardless of which role its UI is showing. The role model itself is well-designed and matches the real domain; what's missing is the server-side enforcement layer to make it a genuine security boundary, not a redesign of the roles themselves.

## Other Implementation Decisions

- **Zustand over Redux/Context** for client state: a single flat store (`src/lib/store.ts`) with a `persist` middleware writing a deliberately small, deliberately chosen subset (`theme`, `widgets`, `hiddenWidgets`, `favourites`, `user`) to `localStorage`. Chosen for its minimal boilerplate relative to Redux and its built-in persistence middleware, appropriate for an app with one global store rather than many independent slices.
- **A custom `useFetch` hook instead of adopting `@tanstack/react-query`** (despite the latter being a listed dependency): every view manages its own fetch/loading/error state independently. This is simpler to reason about per-view at the current scale, at the cost of no shared cache/deduplication across views — flagged in `PROJECTFLOW_ROADMAP.md` as worth reconsidering if the app grows.
- **JSON-string columns instead of relational child tables** for one-to-many-shaped data (`teamMembers`, `tags`, `participants`, `agenda`, `skills`, `languages`, etc.) — avoids a proliferation of small join tables for data that, at this project's scale, doesn't need to be queried relationally. Documented explicitly as a deliberate tradeoff in `DATABASE_GUIDE.md` §2, not an oversight — the cost is that a few routes (`users/[id]`, `analytics`) have to load whole tables and filter in JavaScript instead of using a relational query.
- **Bun as the primary package manager/runtime**: `package.json` scripts assume `bun`/`bunx` (e.g. `bun .next/standalone/server.js` in `start`). Chosen for its speed advantages during development (install, dev server restart) — the app also runs fine under plain Node for most individual commands, so this isn't a hard lock-in, but it is the tested and documented path.
- **No automated test suite**: verification has been entirely manual/agent-driven (see `worklog.md`'s multiple audit passes and `TESTING_GUIDE.md`). This was an implicit prioritization of shipping/demoing working features within a coursework timeline over building test infrastructure — explicitly flagged in `PROJECTFLOW_ROADMAP.md` as a next priority if more time becomes available.
