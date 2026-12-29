# ProjectFlow

**Final Year Project Management System** for the Royal University of Phnom Penh (RUPP).

ProjectFlow gives students, supervisors, and administrators a single workspace to track final-year research projects from proposal through defense — project tracking, supervisor review queues, meeting scheduling, a university calendar, direct messaging, department/student directories, a news & gallery hub, and campus administration.

> **Documentation**: the full documentation set lives in [`docs/`](./docs/MASTER_INDEX.md) — start there for architecture, API reference, permissions, security posture, deployment, and more. This README is a project overview and quick-start; `docs/` is the detailed source of truth.

## Project Overview

- **Status**: ~92% complete, readiness score 9/10 for a final-presentation demo (see [`docs/PROJECTFLOW_ROADMAP.md`](./docs/PROJECTFLOW_ROADMAP.md)).
- **Architecture**: a single Next.js 16 application serving both the UI (a client-rendered SPA shell driven by Zustand state, not file-based routing) and its own JSON API (~30 Route Handlers) against a local SQLite database via Prisma. See [`docs/SYSTEM_ARCHITECTURE.md`](./docs/SYSTEM_ARCHITECTURE.md) for diagrams.
- **Roles**: Student, Supervisor, Administrator (a fourth database role, Faculty, is directory-only and cannot log in). See [`docs/PERMISSIONS.md`](./docs/PERMISSIONS.md).

## Features

| Area | What's there |
|---|---|
| Authentication | Custom credential login, scrypt-hashed passwords |
| Dashboard | Role-aware widgets: weather, quote of the day, activity feed, deadlines, proposal download |
| Projects | Full CRUD (create/edit/delete), grid + Kanban board views, validated forms |
| Review Queue | Supervisor approves/requests changes on student submissions |
| My Students / My Projects | Role-specific rosters and project lists |
| Meetings | Scheduling, notes, action items |
| Calendar | Personal / faculty / global events, month/week/day/agenda views |
| Notifications | Read/archive/clear, filterable feed |
| Analytics | Real aggregated charts: activity heatmap, submission trends, status/department distribution |
| Messaging | Text, voice notes, file attachments, optional real-time layer |
| Admin Panel | Platform-wide user/faculty/content overview |
| Departments & Students | Directories with real search/filtering |
| News & Gallery | Content browsing, comments, photo lightbox |

Full module-by-module status (including a few honestly-labeled "coming soon" items) is in [`docs/FEATURE_MATRIX.md`](./docs/FEATURE_MATRIX.md).

## Technology Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- **Styling**: Tailwind CSS v4, shadcn/ui over Radix UI, Framer Motion
- **State**: Zustand (persisted subset to `localStorage`)
- **Database**: SQLite via Prisma 6 (schema-push workflow)
- **Auth**: custom scrypt-based password hashing (no third-party auth provider — see [`docs/DECISIONS.md`](./docs/DECISIONS.md) for why)
- **Charts**: Recharts · **Drag & drop**: dnd-kit · **Docs**: `docx` (generated proposal downloads)
- **Package manager / runtime**: Bun

Full stack detail: [`docs/PROJECTFLOW_CONTEXT.md`](./docs/PROJECTFLOW_CONTEXT.md) §10.

## Folder Structure

```
Projectflow/
├─ prisma/schema.prisma       # database schema (15 models, see docs/DATABASE_GUIDE.md)
├─ db/custom.db                # SQLite database file
├─ scripts/                    # seed.ts (demo), seed-production.ts (real deploy), generate-proposal.js
├─ storage/                    # uploaded files, when online storage is not set
├─ download/                   # generated proposal .docx output
├─ mini-services/chat-service/ # optional real-time chat microservice
├─ docs/                       # the full documentation set — start at docs/MASTER_INDEX.md
├─ worklog.md                  # chronological engineering log
└─ src/
   ├─ app/
   │  ├─ api/                  # ~30 API route handlers
   │  └─ page.tsx              # the entire client SPA shell
   ├─ components/
   │  ├─ app/                  # sidebar, command palette, notification panel
   │  ├─ ui/                   # shadcn/Radix primitives
   │  ├─ views/                # 26 page-level view components
   │  └─ ui-shared.tsx         # shared cross-view components
   ├─ hooks/                    # useFetch, useMobile, useToast, useAudioRecorder
   └─ lib/                      # store.ts (Zustand), constants.ts, db.ts, password.ts
```

Full detail: [`docs/PROJECTFLOW_CONTEXT.md`](./docs/PROJECTFLOW_CONTEXT.md) §12.

## Installation

```bash
git clone <repository-url>
cd Projectflow
bun install
```

## Environment Setup

Copy the template and fill it in:

```bash
cp .env.example .env
```

```
DATABASE_URL=file:../db/custom.db
SESSION_SECRET=            # optional in dev; REQUIRED in production (openssl rand -base64 48)
```

Full first-time setup (including database creation, environment variables, and seeding): [`docs/ENVIRONMENT_SETUP.md`](./docs/ENVIRONMENT_SETUP.md).

```bash
bun run db:generate
bun run db:push
bun run db:seed              # local dev / demo — generic dataset + the RUPP demo accounts below
# bun run db:reset            # wipe + re-push + re-seed in one step
# bun run db:seed:production   # real deployment — master data + one real admin only
```

## Running Locally

```bash
bun run dev
```

Visit **http://localhost:3000**. Demo accounts (these are the ones shown on the login screen):

| Role | Email | Password |
|---|---|---|
| Student | `ite24001@rupp.edu.kh` | `student24001` |
| Supervisor | `sok.dara@rupp.edu.kh` | `supervisor001` |
| Admin | `admin@projectflow.edu` | `admin123` |

A full guided walkthrough of every role is in [`docs/DEMO_SCRIPT.md`](./docs/DEMO_SCRIPT.md); a module-by-module manual test plan is in [`docs/TESTING_GUIDE.md`](./docs/TESTING_GUIDE.md).

## Deployment

```bash
bun run build   # next build + copies static assets into the standalone output
bun run start   # NODE_ENV=production bun .next/standalone/server.js
```

**Important**: ProjectFlow's SQLite database and local-disk file storage require **persistent disk** at the deployment target — this rules out an unmodified serverless/ephemeral host (e.g. plain Vercel) without first migrating the database and file storage elsewhere. Full deployment guidance, troubleshooting, and what a Vercel migration would actually require: [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md).

## Screenshots

> _Add screenshots here before submission — suggested set: Landing page, Login, Dashboard (Student/Supervisor/Admin), Projects grid + Kanban, Review Queue, Calendar, Analytics, Admin Panel._

| Landing | Dashboard | Projects |
|---|---|---|
| _placeholder_ | _placeholder_ | _placeholder_ |

| Review Queue | Calendar | Analytics |
|---|---|---|
| _placeholder_ | _placeholder_ | _placeholder_ |

## Documentation Index

See [`docs/MASTER_INDEX.md`](./docs/MASTER_INDEX.md) for the complete list. Highlights:

- [`PROJECTFLOW_CONTEXT.md`](./docs/PROJECTFLOW_CONTEXT.md) — vision, scope, workflows, business rules
- [`PROJECTFLOW_RULES.md`](./docs/PROJECTFLOW_RULES.md) — the permanent development guide
- [`SYSTEM_ARCHITECTURE.md`](./docs/SYSTEM_ARCHITECTURE.md) — full architecture with diagrams
- [`API_GUIDE.md`](./docs/API_GUIDE.md) — every endpoint documented
- [`SECURITY.md`](./docs/SECURITY.md) — honest security posture
- [`KNOWN_ISSUES.md`](./docs/KNOWN_ISSUES.md) — every known limitation, disclosed plainly

## Contributors

- RUPP ProjectFlow development team — Final Year Project, Royal University of Phnom Penh.

See [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md) for coding conventions, branch/commit conventions, and the pull request checklist.

## License

Not currently specified — add a license before any public/external distribution.
