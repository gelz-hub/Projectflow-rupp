# ProjectFlow — Project Context

> Source of truth for what ProjectFlow is, who it's for, and how it's built. Every fact in this document is verified against the actual codebase at `c:/RUPP projectflow/Projectflow` as of the pre-defense-final-review pass (see `worklog.md`). Nothing here is aspirational unless explicitly marked as such.

## 1. Project Overview

**ProjectFlow** is a Final Year Project (FYP) management platform built for the **Royal University of Phnom Penh (RUPP)**. It gives students, supervisors, and administrators a single workspace to track final-year research projects from proposal through defense: project tracking, supervisor review queues, meeting scheduling, a university calendar, direct messaging, department/student directories, a news & gallery hub, and campus administration.

It is implemented as a single Next.js 16 application — a client-rendered SPA-style shell (`src/app/page.tsx`) that drives everything through a Zustand-managed `view` state rather than Next.js file-based routing, backed by roughly 30 Next.js Route Handlers under `src/app/api/**` and a SQLite database via Prisma.

## 2. Vision

A university's final-year project lifecycle — proposal, supervision, weekly reporting, review, defense — currently lives across email threads, spreadsheets, and in-person meetings. ProjectFlow's vision is to replace that with one system where a student's progress, a supervisor's queue of pending reviews, and a department's overall research output are all visible in real time, from one login.

## 3. Mission

Give every RUPP student a clear, always-up-to-date view of their project status and deadlines; give every supervisor a lightweight queue to review and approve submissions without chasing students; give administrators a single dashboard over users, faculties, and content across all 8 RUPP faculties/institutes.

## 4. Goals

- Centralize final-year project tracking (status, progress, deadlines, team, supervisor) in one place.
- Make the student → supervisor feedback loop (weekly reports, proposals, defense requests) a few clicks instead of an email chain.
- Give supervisors and admins real analytics (contribution activity, submission trends, project status distribution) instead of manually compiled reports.
- Keep the whole platform usable and responsive across desktop, laptop, tablet, and mobile — supervisors and students should be able to review work from a phone.
- Ship something a small team can build, seed, demo, and defend within a university project timeline — not an enterprise-scale multi-tenant SaaS.

## 5. Scope

**In scope (implemented):** authentication (custom, credential-based), role-based navigation for 3 roles, project CRUD, meeting scheduling, a personal + university calendar, a supervisor review queue for submissions, a "My Students" roster for supervisors, direct messaging (with an optional real-time layer), notifications, analytics dashboards, a news/announcements/events hub, a photo gallery, department and student/faculty directories, an admin panel, file upload (for chat attachments), and a generated `.docx` project proposal download.

**Explicitly out of scope / not built:** a dedicated Settings page or self-service profile editor beyond the one edit-profile dialog on a user's own profile view; per-project file storage and per-project discussion threads (the UI has tabs for these but they intentionally show honest "coming soon" empty states — see §"Honest Coming-Soon Items" below); any server-verified session/authentication token system (see Security below); multi-tenant support for universities other than RUPP; a mobile native app.

## 6. Target Users

RUPP students, supervisors (faculty who supervise final-year projects), and platform administrators. The seed data models a single Cambodian public university with 8 faculties/institutes (IT Engineering, IISPP, IFL, Faculty of Science, Faculty of Engineering, Faculty of Development Studies, Faculty of Education, Faculty of Social Science and Humanities).

## 7. User Roles

The system recognizes four role values at the database level (`User.role`: `STUDENT | FACULTY | SUPERVISOR | ADMIN`), but **only three can actually log in** — the login route (`src/app/api/auth/login/route.ts`) explicitly rejects any role outside `['STUDENT', 'SUPERVISOR', 'ADMIN']` with a 403. `FACULTY` is a real, seeded role (used for department "faculty" listings and as project supervisors resolved by id) but has no login credentials and no dedicated app experience — it exists as directory/reference data, not an active account type. Full permission detail lives in `PERMISSIONS.md`.

| Role | Can log in? | Summary |
|---|---|---|
| **STUDENT** | Yes | Tracks their own projects, submits weekly reports, browses departments/news/gallery, messages, uses the calendar. |
| **SUPERVISOR** | Yes | Reviews student submissions (Review Queue), manages "My Students", plus everything a student can see except student-only views. |
| **ADMIN** | Yes | Full Campus Administration panel (users, faculties, content, system), plus everything else. |
| **FACULTY** | No | Directory-only role: appears in department faculty lists and as a project's `supervisorName`/`supervisorId` target; has no session, no dashboard, no navigation of its own. |

## 8. Core Workflows

These are the actual, code-verified end-to-end flows (all confirmed working live as of the pre-defense-final-review):

1. **Login** → `POST /api/auth/login` with email + password → scrypt-verified against `User.password` → client stores the returned user object in the Zustand store (persisted to `localStorage`) → routed to `dashboard`.
2. **Student submits a weekly report** → `MyProjectsView` → "Submit weekly report" button → `POST /api/submissions` with `type: WEEKLY_REPORT`, the student's id/name, and the **project's own `supervisorId`** → creates a `Submission` row with `status: PENDING`.
3. **Supervisor reviews a submission** → `ReviewQueueView` fetches `GET /api/submissions?supervisorId=<id>&status=PENDING` → clicking Approve/Request changes calls `PATCH /api/submissions` with `action: APPROVE | REJECT` → submission's `status`/`reviewedAt`/`feedback` updated, removed from the pending list.
4. **Project lifecycle** → any authenticated view can `POST /api/projects` (create), `PUT /api/projects/[id]` (edit — status, progress, deadline, supervisor, department, team, tags), `DELETE /api/projects/[id]` (delete, with a confirmation dialog). All three are wired through the shared `ProjectFormDialog` component.
5. **Meeting scheduling** → `MeetingsView` → "Schedule meeting" dialog → `POST /api/meetings` (title/date/duration/location/agenda required) → appears immediately in the Upcoming list.
6. **Calendar events** → `CalendarView` → create/edit/delete personal, faculty-scoped, or (admin-only) global events via `POST` / `PUT` / `DELETE /api/calendar`.
7. **Messaging** → `MessagesView` → `POST /api/conversations` (finds-or-creates a DIRECT conversation between two users) → `POST /api/messages` to send; supports text, voice notes (recorded client-side, uploaded as a data URL), and file attachments via `POST /api/upload`.
8. **Follow / social graph** → any profile view → `POST /api/follow/[targetId]` / `POST /api/follow/[targetId]/unfollow` → updates the `Follow` table and the follower/following counts shown on profiles.
9. **News comments** → `NewsDetailView` → `POST /api/comments` (validated: requires a real `contentId` and non-empty body).
10. **Proposal download** → dashboard "Proposal" button → `GET /api/proposals/generate` → server runs `scripts/generate-proposal.js` to build a 9-chapter `.docx` on demand and streams it back.
11. **Admin user/content management** → `AdminView` reads `GET /api/users`, `/api/departments`; "Add user" and per-tab content management are present in the UI but the underlying create/edit endpoints for admin-driven user/content management are limited — see `FEATURE_MATRIX.md` for the honest per-action breakdown.

### Honest "Coming Soon" items

Per the production-readiness audit, the Project Detail page's **Discussion** and **Files** tabs intentionally show empty states ("coming in a future update") instead of fake data — there is no `Comment`-on-`Project` or per-project file-storage schema/endpoint. This was a deliberate choice (removing misleading mock data) documented in `worklog.md`, not an oversight.

## 9. Business Rules

Rules actually enforced by the code (not aspirational):

- A user's `role` at login must be `STUDENT`, `SUPERVISOR`, or `ADMIN`; any other value is rejected (403).
- A project must have a `title`, `description`, `deadline`, and a `supervisorId` that resolves to a real `User` row; the server re-resolves `supervisorName`/`supervisorAvatar` from that user rather than trusting client-supplied display strings.
- A project's `status` must be one of `IN_PROGRESS | UNDER_REVIEW | COMPLETED | OVERDUE`; `progress` is clamped to 0–100.
- A user cannot follow themselves (`POST /api/follow/[targetId]` returns 400 if `followerId === targetId`).
- File uploads are limited to a 22-extension allowlist and 50MB, with a generated UUID filename (never trusts the client's original filename for storage).
- A comment requires a non-empty body and a `contentId` that references a real `Content` row.
- Submissions move through exactly three states: `PENDING → APPROVED` or `PENDING → CHANGES_REQUESTED` (there is no re-submission-to-pending transition modeled).
- Passwords are never stored or compared in plaintext (scrypt-hashed via `src/lib/password.ts`) and are never returned by any API response (`omit: { password: true }` on every user query).

## 10. Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack dev/build), React 19 |
| Language | TypeScript 5 (strict mode, `noImplicitAny: false`) |
| Styling | Tailwind CSS v4, `tailwindcss-animate`, a large hand-written utility layer in `globals.css` |
| UI primitives | shadcn/ui pattern over Radix UI (48 components in `src/components/ui/`) |
| Icons | lucide-react |
| Animation | Framer Motion |
| State management | Zustand (with `persist` middleware → `localStorage`) |
| Forms | react-hook-form + `@hookform/resolvers` + zod (present as dependencies; usage varies by form — several forms use plain `useState` instead) |
| Data fetching | A small custom `useFetch` hook (`src/hooks/use-fetch.ts`) wrapping `fetch` — **not** TanStack Query, despite `@tanstack/react-query` being a listed dependency |
| Charts | Recharts |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` (Projects Kanban board) |
| Database | SQLite (file-based, `db/custom.db`) |
| ORM | Prisma 6 (`@prisma/client`), schema-push workflow (`prisma db push`), no migration history |
| Password hashing | Node's built-in `crypto.scryptSync` (no bcrypt/argon2 dependency) |
| Real-time (optional) | `socket.io-client`, pointed at a separate mini-service on port 3001 for chat; the app degrades gracefully to plain HTTP polling if that service isn't running |
| Package manager / runtime | Bun (scripts use `bun`/`bunx`; the dev server also runs fine under plain `next dev`) |
| Document generation | `docx` library, invoked via a child-process script (`scripts/generate-proposal.js`) |
| Toasts | `sonner` |

**Present but effectively unused:** `next-auth` is a listed dependency but is never imported or wired up anywhere in `src/` — there is no NextAuth route handler, provider, or session. All authentication is a custom credential-check endpoint (see `SYSTEM_ARCHITECTURE.md`).

## 11. Current Architecture (summary)

A single Next.js app serves both the UI and its own API:

- **Client shell**: `src/app/page.tsx` renders one of ~25 "views" based on a Zustand `view` string — there is no Next.js file-based page routing beyond the single root route and the API routes. Navigation is `navigate(viewId, params)`, not URL changes.
- **API layer**: ~30 Route Handlers under `src/app/api/**`, each a thin function that validates input (to varying degrees — see `API_GUIDE.md`) and calls Prisma directly. No middleware, no shared auth guard, no rate limiting.
- **Data layer**: Prisma Client (singleton in `src/lib/db.ts`) against a local SQLite file. No `@relation`s are declared in the schema — every foreign-key-shaped field (`supervisorId`, `departmentId`, `contentId`, etc.) is a plain unconstrained string column.
- **Auth**: stateless credential check only. No cookies, no JWT, no server session. The client stores the returned user object and, for a couple of routes, resends the user's id via an `x-user-id` header — which is unverified and spoofable. Full detail and diagrams in `SYSTEM_ARCHITECTURE.md`.

## 12. Folder Structure

```
Projectflow/
├─ prisma/
│  └─ schema.prisma          # 15 models, no relations declared
├─ db/
│  └─ custom.db              # SQLite database file
├─ scripts/
│  ├─ seed.ts                # demo data generator
│  └─ generate-proposal.js   # builds the downloadable .docx proposal
├─ public/
│  └─ uploads/                # user-uploaded chat attachments land here
├─ download/                  # generated proposal .docx output lands here
├─ mini-services/
│  └─ chat-service/           # optional standalone socket.io chat server (port 3001)
├─ examples/
│  └─ websocket/               # scratch/reference code, excluded from the TS build
├─ docs/                       # this documentation set
├─ worklog.md                  # append-only chronological engineering log (source of truth for history)
└─ src/
   ├─ app/
   │  ├─ api/                  # ~30 Route Handlers, one folder per resource
   │  ├─ layout.tsx
   │  ├─ page.tsx               # the entire client SPA shell
   │  └─ globals.css
   ├─ components/
   │  ├─ app/                  # sidebar, command palette, notification panel, marketing shell, footer
   │  ├─ ui/                   # 48 shadcn/Radix primitives
   │  ├─ views/                # 26 page-level view components
   │  └─ ui-shared.tsx         # shared cross-view components (AvatarStack, ProgressRing, StatusPill, SmartImage, EmptyState, SectionHeading)
   ├─ hooks/                    # use-fetch, use-mobile, use-toast, use-audio-recorder
   └─ lib/                      # store.ts (Zustand), constants.ts, db.ts, password.ts, socket.ts, utils.ts
```

## 13. Project Scope Summary

ProjectFlow is a **university coursework / final-year-project-grade** application: fully functional against a real database for a single-institution demo, deliberately scoped away from multi-tenant, high-concurrency, or adversarial-input production hardening. See `SYSTEM_ARCHITECTURE.md` §Current Limitations and `PROJECTFLOW_ROADMAP.md` for the honest gap list. Overall completion is estimated at **~92%**, with a final-presentation readiness score of **9/10** (both figures carried forward from the `pre-defense-final-review` entry in `worklog.md`).
