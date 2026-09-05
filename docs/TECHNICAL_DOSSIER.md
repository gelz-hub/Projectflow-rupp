# ProjectFlow
## Technical Dossier — Final Year Project

**A Final-Year-Project Management System for the Royal University of Phnom Penh**

*Prepared for Final Year Project submission and defense. Every statement in this document has been verified directly against the ProjectFlow source code as of the current repository state (September 2026). Where a capability does not exist in the codebase, it is explicitly marked **Not Implemented** rather than assumed.*

---

## Table of Contents

1. Project Overview
2. Technology Stack
3. Frontend Structure
4. Backend Structure
5. Database Structure
6. System Architecture
7. Feature Breakdown
8. Folder Structure
9. Security
10. Data Flow
11. Design Patterns
12. Deployment
13. Limitations
14. Defense Preparation
15. Summary Table

---

## 1. Project Overview

### 1.1 Problem Statement

The Final Year Project (FYP) process at the Royal University of Phnom Penh — as at most universities — spans proposal submission, ongoing supervision, periodic progress reporting, and eventual defense. Managed without a dedicated system, this process typically relies on a fragmented mix of email, spreadsheets, paper forms, and in-person meetings.

### 1.2 Existing Process Issues

- **No single source of truth.** A student's project status, a supervisor's pending reviews, and a department's project counts live in disconnected records, with no way to cross-check them.
- **No structured feedback loop.** Progress reporting and review happen over email or in person, with no persistent, timestamped record of what was submitted, when, and with what outcome.
- **No centralized institutional visibility.** Administrators must manually compile faculty- and university-level oversight data (active projects, overdue items, supervisor backlogs) that individual supervisors and students hold separately.
- **No integrated communication or scheduling.** Meeting coordination and calendar management happen across ad hoc tools with no institutional consistency.

### 1.3 Solution Provided by ProjectFlow

ProjectFlow is a single, role-aware web application that consolidates the entire FYP lifecycle — project creation, supervision, proposal review, weekly reporting, meeting scheduling, calendaring, direct messaging, and institutional oversight — into one system backed by one database. Three roles (Student, Supervisor, Administrator) share the same application, each seeing a role-appropriate set of views and actions.

### 1.4 Objectives

1. Centralize final-year project tracking in one system visible to every role, replacing the email/spreadsheet status quo.
2. Provide role-appropriate views and a layered permission model (client-side navigation gating plus server-side role/ownership enforcement — see §9).
3. Close the student → supervisor feedback loop with a structured, persistent submission-and-review workflow.
4. Give supervisors a centralized queue of everything awaiting their attention.
5. Give administrators platform-wide visibility into users, faculties, and content.
6. Support meeting and calendar coordination within the same platform.
7. Provide a real, database-derived analytics view of project and platform activity.
8. Work correctly across device sizes, since a large share of students' primary computing device is a phone.

---

## 2. Technology Stack

### 2.1 Frontend

| Technology | Role |
|---|---|
| Next.js 16 (App Router, Turbopack) | Application shell and API host |
| React 19 | UI rendering (Client Components almost exclusively) |
| TypeScript 5 | Static typing across the codebase |
| Tailwind CSS v4 | Utility-first styling |
| shadcn/ui over Radix UI | Accessible, unstyled interactive primitives (dialog, dropdown, tabs, tooltip, etc.) |
| Framer Motion | Page transitions, hover/press micro-interactions |
| Zustand 5 | Client-side application state (single store) |
| Recharts | Analytics charts |
| dnd-kit | Drag-and-drop Kanban board (Projects view) |
| react-day-picker, date-fns | Calendar rendering and date logic |
| sonner | Toast notifications |
| next-themes | Light/dark theme switching |
| socket.io-client | Optional real-time messaging transport |

### 2.2 Backend

| Technology | Role |
|---|---|
| Next.js Route Handlers | ~34 `route.ts` files under `src/app/api/**`, one exported `GET`/`POST`/`PUT`/`PATCH`/`DELETE` per resource — there is no separate backend service or framework layer (no tRPC, no GraphQL, no Express) |
| Prisma 6 (`@prisma/client`) | ORM / query builder — every database access goes through it |
| `jose` | HS256 JWT signing/verification for the session cookie |
| Node.js built-in `crypto` | `scryptSync` password hashing, `timingSafeEqual` constant-time comparison |
| `docx` | Generates the downloadable `.docx` project-proposal document |
| `sharp` | Image processing dependency (build-time asset handling) |

### 2.3 Database

- **Engine**: SQLite — a single local file, `db/custom.db`.
- **Access**: Prisma Client, instantiated as a singleton in `src/lib/db.ts`.
- **Workflow**: schema-push (`prisma db push`), not migration-based — there is no migrations folder.
- **Schema**: 17 models in `prisma/schema.prisma` (see §5).

### 2.4 Authentication

- **Custom, from-scratch** credential authentication — not Firebase Authentication, not NextAuth (despite `next-auth` being listed in `package.json`, it is not imported anywhere in the codebase).
- Password hashing via `scrypt` (`src/lib/password.ts`); session issuance via a signed JWT cookie (`src/lib/session.ts`), verified on every API request by `src/proxy.ts` (Next.js 16's middleware-equivalent file convention).

### 2.5 Deployment Tools

- **Runtime/package manager**: Bun (all `package.json` scripts assume `bun`/`bunx`; plain Node.js works for most individual commands).
- **Build output**: `next.config.ts` sets `output: "standalone"` — the app builds to a self-contained Node/Bun server bundle for a persistent-disk host, not a serverless-per-route deployment.
- **Optional companion process**: `mini-services/chat-service`, an independent Socket.IO server (default port 3001) for real-time message delivery. Messaging works over plain HTTP if this process is not running.

### 2.6 Present but Unused

Verified as installed dependencies with **zero** call sites in `src/`: `next-auth`, `firebase`, `firebase-admin` (only initialization-scaffolding files exist, never imported by a route or view), and `zod` (present in `package.json`; all request validation is hand-written inline in each route handler, not schema-driven).

---

## 3. Frontend Structure

### 3.1 Architecture

ProjectFlow's frontend is a **client-rendered single-page application hosted inside a single Next.js route**. `src/app/page.tsx` is the only meaningful page: it reads a `view` value out of the Zustand store and renders the matching component from a `PUBLIC_VIEWS`/`APP_VIEWS` lookup table. There is no file-based page routing beyond this root route, no `next/link`/`useRouter` navigation, and no `middleware.ts` (routing/auth-gating instead happens through `src/proxy.ts` at the API layer and `canAccess()` at the render layer).

```mermaid
graph TD
    Page["src/app/page.tsx<br/>reads `view` from the Zustand store,<br/>picks a portal shell by role,<br/>renders the matching view component"]
    Store["Zustand store<br/>src/lib/store.ts<br/>view, params, user, theme, widgets,<br/>sidebarOpen, notifPanelOpen, commandOpen"]
    Views["src/components/views/*<br/>30 view/dialog components"]
    Shared["src/components/ui-shared.tsx<br/>AvatarStack, ProgressRing, StatusPill,<br/>SmartImage, EmptyState, SectionHeading"]
    UI["src/components/ui/*<br/>25 shadcn/Radix primitives"]
    Portals["src/components/portals/*<br/>user-portal/ + admin-portal/ shells"]
    App["src/components/app/*<br/>command-palette, notification-panel,<br/>marketing-shell, footer"]
    Hooks["src/hooks/*<br/>useFetch, useAudioRecorder"]
    EB["ErrorBoundary<br/>src/components/error-boundary.tsx<br/>wraps the whole tree in layout.tsx"]

    Page --> Store
    Page --> Views
    Page --> Portals
    Page --> App
    Views --> Shared --> UI
    Views --> Hooks -->|fetch| API["/api/* route handlers"]
    EB --> Page
```

### 3.2 Pages (Views)

`ViewId` (`src/lib/store.ts`) enumerates **29 navigable views**, grouped by access level:

| Group | Views |
|---|---|
| Public (no login) | `landing`, `features`, `events`, `faq`, `login` |
| Shared (all 3 roles) | `dashboard`, `news`, `news-detail`, `gallery`, `departments`, `department-detail`, `students`, `student-profile`, `projects`, `project-detail`, `analytics`, `calendar`, `meetings`, `meeting-detail`, `notifications`, `messages`, `settings`, `proposals`, `proposal-detail` |
| Student-only | `my-projects` |
| Supervisor-only | `review-queue`, `my-students` |
| Admin-only | `admin`, `audit-logs` |

Navigation is a `navigate(view, params)` call against the store, with an in-store history stack (`back()`) rather than the browser's own history API.

### 3.3 Components

- **`views/*`** (30 files) — one component per page-level view, plus `project-form-dialog.tsx`, a modal reused for both project creation and editing.
- **`ui-shared.tsx`** — cross-view building blocks (`AvatarStack`, `ProgressRing`, `StatusPill`, `SmartImage`, `EmptyState`, `SectionHeading`) that consolidate logic that was previously duplicated per view.
- **`ui/*`** — 25 shadcn/Radix primitives (dialog, dropdown-menu, tabs, tooltip, select, accordion, calendar, etc.), pruned to only those actually used.
- **`portals/*`** — `user-portal/` (Student/Supervisor sidebar + topbar) and `admin-portal/` (Admin management-console sidebar + topbar), sharing common chrome (logo button, account-footer dropdown, theme toggle, notification bell) from `portals/shared/`. This portal split is presentation-only — it does not change navigation, auth, or which API routes exist.
- **`app/*`** — `command-palette.tsx` (⌘K quick navigation), `notification-panel.tsx`, `marketing-shell.tsx` (wraps the public pages), `footer.tsx`.

### 3.4 State Management

- **Zustand** is the sole client-state library — no Redux, no React Context-based global state. `useAppStore` (`src/lib/store.ts`) is a single flat store covering navigation (`view`, `params`, `_history`), auth (`user`), UI toggles (`sidebarOpen`, `notifPanelOpen`, `commandOpen`), theme, and dashboard widget personalization.
- A `persist` middleware writes a deliberately small subset — `{ theme, widgets, hiddenWidgets, favourites, user }` — to `localStorage`; navigation state resets on page reload.
- **Server data fetching** uses a small custom hook, `useFetch<T>(url, deps)` (`src/hooks/use-fetch.ts`), wrapping `fetch` + `useState`/`useEffect` and exposing `{ data, loading, error, refetch, setData }`. There is no shared query cache or request deduplication — each view fetches its own data independently.
- **Resilience**: an app-wide `ErrorBoundary` class component (`src/components/error-boundary.tsx`) wraps the entire tree in `layout.tsx`, so an unexpected render-time exception in one view shows a recoverable "Something went wrong" panel rather than a blank white screen.

---

## 4. Backend Structure

### 4.1 API Architecture

Every backend endpoint is a plain **Next.js Route Handler** — an exported async `GET`/`POST`/`PUT`/`PATCH`/`DELETE` function inside a `route.ts` file under `src/app/api/`. There are **34 route files** covering 24 resource areas. There is no controller/service/repository layering on top of this — each handler inlines its own validation and calls Prisma directly.

```mermaid
graph LR
    Req["Incoming /api/* request"] --> Proxy["src/proxy.ts<br/>verifies session cookie,<br/>strips + re-attaches x-user-id/x-user-role"]
    Proxy -->|mutation, no session| Reject401["401 Authentication required"]
    Proxy -->|ok| Handler["Route handler<br/>(GET/POST/PUT/PATCH/DELETE)"]
    Handler --> Guard{"requireRole() / getServerIdentity()<br/>src/lib/auth-server.ts"}
    Guard -->|role not allowed| Reject403["403 Forbidden"]
    Guard -->|allowed| Validate{"Inline field + existence validation"}
    Validate -->|invalid| Err["400 / 404 / 409 { error }"]
    Validate -->|valid| DB["Prisma Client<br/>db.<model>.findMany/create/update/delete"]
    DB --> Resp["200/201 { item / items }"]
```

### 4.2 Services (Cross-Cutting `src/lib/*` Modules)

| Module | Responsibility |
|---|---|
| `db.ts` | Prisma Client singleton (avoids exhausting connections on dev hot-reload) |
| `session.ts` | Signs/verifies the HS256 JWT session token (`jose`); refuses to boot in production without a real `SESSION_SECRET` |
| `auth-server.ts` | `getServerIdentity()` reads the proxy-verified identity from request headers; `requireRole(req, roles)` returns the identity or a ready-to-return 401/403 |
| `rate-limit.ts` | In-memory fixed-window limiter (`rateLimit(key, limit, windowMs)`) — used to throttle login attempts |
| `password.ts` | `hashPassword` / `verifyPassword` (scrypt, salted, constant-time compare) |
| `notify.ts` | `notify()` and `logActivity()` — the only code paths that write `Notification`/`Activity` rows, called (best-effort, non-blocking) from mutating routes such as submission review and project updates |
| `utils.ts` | `cn()` class merging, `parseJson<T>(value, fallback)` — the single safe entry point for reading every JSON-string column |
| `socket.ts` | Client-side Socket.IO connector, only active when `NEXT_PUBLIC_CHAT_URL` is set |

### 4.3 Controllers

There is no separate "controller" layer distinct from the route handlers themselves — each `route.ts` function *is* the controller: it authenticates/authorizes the caller, validates the request body, invokes Prisma, and shapes the JSON response, all in one function body. This is a deliberate simplicity choice appropriate to the project's scale (see §11, Design Patterns).

### 4.4 Business Logic — Representative Examples

- **Duplicate-title prevention** (`POST`/`PUT /api/projects[/[id]]`): a new/renamed project title is rejected with `409` if a non-archived project already has that exact title.
- **Foreign-key existence checks**: `supervisorId`/`departmentId` supplied to the Projects API are verified against real `User`/`Department` rows before being written — bad ids are rejected with `400` rather than silently stored.
- **Ownership-aware mutation guards**: `PUT /api/users/[id]/profile` allows a caller to edit only their own profile unless they are `ADMIN`; `PATCH /api/submissions` allows a `SUPERVISOR` to act only on submissions actually routed to them (`existing.supervisorId === identity.userId`); Calendar's `PUT`/`DELETE` allow only the event's owner or an `ADMIN`, and only an `ADMIN` may create/edit a `GLOBAL`-visibility event — all enforced server-side, not just hidden in the UI.
- **Multi-stage Proposal workflow** (`src/app/api/proposals/**`): a `Proposal` moves through `DRAFT → SUBMITTED → SUPERVISOR_REVIEW → ADMIN_REVIEW → APPROVED | REJECTED`. Every transition is both role-checked (e.g. only the owning `STUDENT` may `SUBMIT`; only the assigned `SUPERVISOR` may act at `SUPERVISOR_REVIEW`; only `ADMIN` may act at `ADMIN_REVIEW`) and recorded as an immutable `ProposalReview` row, giving a full, queryable audit trail rather than just the proposal's current state.
- **Notification fan-out**: approving/rejecting a submission or proposal calls `notify()` to create a recipient-scoped notification and `logActivity()` to append to the activity feed that backs the Dashboard and Analytics.

---

## 5. Database Structure

### 5.1 Main Entities

17 Prisma models, all with `id String @id @default(cuid())` primary keys:

`User`, `Department`, `Content`, `Project`, `GalleryImage`, `Notification`, `Activity`, `Meeting`, `CalendarEvent`, `Comment`, `Testimonial`, `Conversation`, `Message`, `Follow`, `Submission`, `Proposal`, `ProposalReview`.

### 5.2 Relationships

**Deliberate design choice**: with a single exception, every cross-model reference (`supervisorId`, `departmentId`, `authorId`, `contentId`, `conversationId`, `projectId`, etc.) is a plain, unconstrained `String`/`String?` column — not a Prisma `@relation`, and not a database-level foreign key. Referential integrity is enforced, where it is enforced at all, in the API layer by explicit `findUnique` existence checks (see §4.4), not by SQLite itself.

- The **one real relation** in the schema is `ProposalReview.proposalId → Proposal`, declared with `@relation(...)` and `onDelete: Cascade`.
- The **one composite unique constraint** is `Follow.@@unique([followerId, followingId])`, preventing duplicate follow rows.
- One-to-many-shaped data that does not need relational querying is stored as a **JSON string in a single column** rather than a child table: `Project.teamMembers`/`tags`, `Meeting.participants`/`agenda`/`attachments`/`actionItems`, `Conversation.participants`, `User.skills`/`languages`, `Content.gallery`/`tags`. These are always read through `parseJson<T>()`, never a bare `JSON.parse()`.

### 5.3 Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Project : "supervises (supervisorId)"
    User ||--o{ Submission : "submits (studentId)"
    User ||--o{ Proposal : "authors (studentId)"
    User ||--o{ Follow : "follows/followed"
    User ||--o{ Message : "sends"
    User ||--o{ Notification : "acts as / receives"
    User ||--o{ CalendarEvent : "owns"
    Department ||--o{ Project : "hosts"
    Department ||--o{ Content : "publishes"
    Content ||--o{ Comment : "receives"
    Project ||--o{ CalendarEvent : "scoped by"
    Conversation ||--o{ Message : "contains"
    Project ||--o{ Submission : "tracked in"
    Proposal ||--o{ ProposalReview : "reviewed via (real @relation, cascade delete)"

    User {
        string id PK
        string email UK
        string role "STUDENT|FACULTY|SUPERVISOR|ADMIN"
        string password "scrypt salt:hash"
        string supervisorId
        string departmentId
    }
    Project {
        string id PK
        string title
        string status "IN_PROGRESS|UNDER_REVIEW|COMPLETED|OVERDUE"
        int progress "0-100"
        string supervisorId
        boolean archived
    }
    Submission {
        string id PK
        string type "WEEKLY_REPORT|PROJECT_PROPOSAL|DEFENSE_REQUEST|FINAL_REPORT"
        string studentId
        string supervisorId
        string status "PENDING|APPROVED|CHANGES_REQUESTED"
    }
    Proposal {
        string id PK
        string studentId
        string supervisorId
        string adminReviewerId
        string stage "DRAFT|SUBMITTED|SUPERVISOR_REVIEW|ADMIN_REVIEW|APPROVED|REJECTED"
    }
    ProposalReview {
        string id PK
        string proposalId FK
        string action "SUBMIT|SUPERVISOR_APPROVE|SUPERVISOR_REJECT|ADMIN_APPROVE|ADMIN_REJECT"
    }
    CalendarEvent {
        string id PK
        string visibility "PERSONAL|GLOBAL|PROJECT|FACULTY"
        string ownerId
    }
    Notification {
        string id PK
        string recipientId "null = global broadcast"
        boolean read
        boolean archived
    }
    Meeting {
        string id PK
        datetime date
        string participants "JSON"
    }
    Conversation ||--o{ Message : contains
    Content ||--o{ Comment : receives
```

### 5.4 Database Design Decisions

1. **SQLite over a networked RDBMS** — zero external infrastructure to install/configure; a coursework project cloned and run by graders needs minimal setup friction, and the seed data (a few dozen users/projects) is well within SQLite's comfortable range. Accepted tradeoff: single-writer concurrency, and incompatibility with unmodified serverless hosting (see §12).
2. **Schema-push, not migrations** — appropriate for a single evolving local file with no need for a migration history during active development.
3. **Plain string FKs instead of relations almost everywhere** — avoids a proliferation of small join tables for data that does not need relational querying at this scale; the cost is that a handful of routes (`analytics`, `users/[id]`) load whole tables and filter in application code instead of a relational `WHERE`.
4. **JSON-string columns for one-to-many blobs** (`teamMembers`, `participants`, `skills`, …) — avoids schema churn for loosely-structured, per-record lists that are always read and rewritten as a whole, never queried into individually.
5. **`ProposalReview` as an append-only audit log** with a real cascading relation — the one place where relational integrity mattered enough (an unbroken, orderable review history) to justify a genuine foreign key.

---

## 6. System Architecture

### 6.1 Overall Architecture Diagram

```mermaid
graph TB
    subgraph Client["Browser"]
        SPA["Next.js Client Shell (page.tsx)<br/>Zustand store drives view state"]
    end

    subgraph Server["Next.js Server — single process"]
        Proxy["src/proxy.ts<br/>session verification gate"]
        Routes["34 API Route Handlers<br/>src/app/api/**/route.ts"]
        Prisma["Prisma Client singleton<br/>src/lib/db.ts"]
    end

    subgraph Data["Persistent local disk"]
        SQLite[("SQLite file<br/>db/custom.db")]
        Uploads["public/uploads/<br/>(chat attachments)"]
        Download["download/<br/>(generated .docx proposals)"]
    end

    subgraph Optional["Optional, separate process"]
        ChatSvc["mini-services/chat-service<br/>Socket.IO server, port 3001"]
    end

    SPA -->|fetch/JSON, cookie attached| Proxy --> Routes
    Routes --> Prisma --> SQLite
    Routes --> Uploads
    Routes --> Download
    SPA -.->|socket.io-client, optional —<br/>degrades to HTTP if absent| ChatSvc
```

### 6.2 Client → Server → Database Flow

```mermaid
sequenceDiagram
    participant V as View component
    participant H as useFetch / fetch()
    participant P as src/proxy.ts
    participant R as Route handler
    participant DB as Prisma → SQLite

    V->>V: Client-side validate()
    alt validation fails
        V-->>V: inline error, toast.error, no request sent
    else validation passes
        V->>H: fetch(url, {method, body})
        H->>P: HTTP request (session cookie attached)
        P->>P: verify JWT cookie, strip/re-attach x-user-id/x-user-role
        alt mutation with no valid session
            P-->>H: 401 Authentication required
        else
            P->>R: forward with verified identity headers
            R->>R: requireRole() / getServerIdentity() + inline validation
            alt invalid or forbidden
                R-->>H: 400/403/404/409 { error }
                H-->>V: res.ok === false → toast.error(...)
            else valid
                R->>DB: db.<model>.create/update/delete(...)
                DB-->>R: row(s)
                R-->>H: 200/201 { item }
                H-->>V: toast.success(...), refetch()
            end
        end
    end
```

This client-validate → proxy-authenticate → route-authorize/validate → Prisma → response pattern is consistent across the app's mutating flows (Projects, Meetings, Calendar, Submissions, Proposals).

---

## 7. Feature Breakdown

Each feature below is implemented and verified against the current codebase.

### 7.1 Authentication & Session
- **Purpose**: verify identity and maintain a logged-in state across requests.
- **Roles**: all (Student, Supervisor, Admin log in; `FACULTY` is rejected at login).
- **Workflow**: submit email/password → server rate-limits by IP (10/min) → verifies scrypt hash → issues an httpOnly JWT cookie (1 day, or 30 with "remember me") → client stores the returned user profile in Zustand.
- **Screens**: `login`.

### 7.2 Dashboard
- **Purpose**: a role-aware landing page summarizing what matters today.
- **Roles**: all three, with role-specific widgets (e.g. student workspace card vs. supervisor/admin equivalents).
- **Workflow**: on load, fetches weather, activity feed, and upcoming items; supports per-user widget show/hide/reorder, persisted to `localStorage`.
- **Screens**: `dashboard`.

### 7.3 Project Management
- **Purpose**: track final-year projects from creation to completion.
- **Roles**: create/edit — Supervisor/Admin (edit); creation open to any authenticated role; delete — Admin only; view — all.
- **Workflow**: grid or Kanban board view → create/edit via a validated form dialog (duplicate-title check, supervisor/department existence check) → status/progress updates → archive instead of hard-delete for most workflows.
- **Screens**: `projects`, `project-detail`, `project-form-dialog`.

### 7.4 My Projects & Weekly Reporting
- **Purpose**: a student's personal view of the projects they are a team member of, with one-click weekly report submission.
- **Roles**: Student.
- **Workflow**: submit a `Submission` (type `WEEKLY_REPORT`) targeted at the project's real assigned supervisor → appears in that supervisor's Review Queue.
- **Screens**: `my-projects`.

### 7.5 Review Queue
- **Purpose**: a supervisor's single queue of everything awaiting their decision.
- **Roles**: Supervisor (and Admin).
- **Workflow**: list pending `Submission`s addressed to the caller → Approve or Request Changes with optional feedback → student is notified; supervisors cannot act on another supervisor's queue (server-enforced ownership check).
- **Screens**: `review-queue`.

### 7.6 My Students
- **Purpose**: a supervisor's roster of assigned students and their project progress.
- **Roles**: Supervisor.
- **Workflow**: filters `User` rows by `supervisorId`, joined against those students' projects.
- **Screens**: `my-students`.

### 7.7 Proposal Workflow
- **Purpose**: a structured, auditable multi-stage approval process for a project proposal.
- **Roles**: Student (create/edit/submit own draft), Supervisor (review at `SUPERVISOR_REVIEW`), Admin (final review at `ADMIN_REVIEW`).
- **Workflow**: `DRAFT → SUBMITTED → SUPERVISOR_REVIEW → ADMIN_REVIEW → APPROVED | REJECTED`, each transition role-checked and logged as a `ProposalReview` row.
- **Screens**: `proposals`, `proposal-detail`.

### 7.8 Meetings
- **Purpose**: schedule and record supervision meetings.
- **Roles**: all.
- **Workflow**: create a meeting (title, date, duration, location) → attach free-text notes and checklist-style action items after the fact.
- **Screens**: `meetings`, `meeting-detail`.

### 7.9 Calendar
- **Purpose**: unify personal, faculty, and institution-wide scheduling.
- **Roles**: all (Admin only may publish `GLOBAL` events — server-enforced, not just UI-hidden).
- **Workflow**: create/edit/delete `PERSONAL` events (owner-only mutation, server-checked) and view `GLOBAL`/`FACULTY` events created by others.
- **Screens**: `calendar`.

### 7.10 Notifications
- **Purpose**: a per-user notification feed plus global broadcasts.
- **Roles**: all.
- **Workflow**: server derives the caller's identity from the verified session, scopes reads/bulk actions (`READ_ALL`, `CLEAR_ALL`) to that user's own `recipientId` plus global (`recipientId: null`) rows; a client cannot read or clear another user's personal feed.
- **Screens**: `notifications` (+ the notification bell/panel in the topbar).

### 7.11 Messaging
- **Purpose**: direct communication between users.
- **Roles**: all.
- **Workflow**: text, recorded voice notes, and file attachments (≤50MB, extension-allowlisted); an optional Socket.IO layer delivers messages in real time when `NEXT_PUBLIC_CHAT_URL` is configured and the companion chat service is running, otherwise the UI falls back to plain HTTP.
- **Screens**: `messages`.

### 7.12 Analytics
- **Purpose**: data-driven insight into platform and project activity.
- **Roles**: all (server requires a valid session of any of the three roles).
- **Workflow**: real, database-derived contribution heatmap (365-day activity count), 12-week activity bars, 12-month submission/approval trend, project status distribution, and department distribution — every figure is computed directly from `Activity`/`Submission`/`Project`/`Department` rows, with no synthetic padding.
- **Screens**: `analytics`.

### 7.13 Admin Panel
- **Purpose**: platform-wide administration.
- **Roles**: Admin only.
- **Workflow**: tabs for Users (create user, view all), Supervisors (assign/reassign a student's supervisor), Proposals (final-stage `ADMIN_REVIEW` decisions), Faculties (read-only directory), Content (create news/announcement/event content), System (illustrative platform-health panel — see §13).
- **Screens**: `admin`.

### 7.14 Departments, Students & Follow Graph
- **Purpose**: institutional directories and lightweight social connection.
- **Roles**: all (read); follow/unfollow — any authenticated user.
- **Workflow**: browse departments and their students/projects; view a student/faculty profile; follow/unfollow with live follower/following counts.
- **Screens**: `departments`, `department-detail`, `students`, `student-profile`.

### 7.15 News & Gallery
- **Purpose**: an institutional content hub.
- **Roles**: all (read + comment); content authoring — Admin only.
- **Workflow**: browse news/announcements/events, comment (with single-level replies), browse a categorized photo gallery with a lightbox.
- **Screens**: `news`, `news-detail`, `gallery`.

### 7.16 Settings & Profile
- **Purpose**: self-service account management.
- **Roles**: all, scoped to one's own account (Admin may additionally edit others').
- **Workflow**: theme/appearance, notification preferences, password change (requires proving the current password), a link to the profile editor.
- **Screens**: `settings`, profile edit dialog on `student-profile`.

### 7.17 Proposal Document Generation
- **Purpose**: produce a formatted starting document for the formal written proposal.
- **Roles**: all.
- **Workflow**: on-demand `.docx` generation and download via `GET /api/proposals/generate`.
- **Screens**: Dashboard's "Proposal" button.

### 7.18 Global Search
- **Purpose**: one query across multiple resource types.
- **Roles**: all.
- **Workflow**: `GET /api/search` returns grouped results across students, projects, departments, faculty, and content.
- **Screens**: the topbar search input / command palette.

### 7.19 Not Implemented (Honest Placeholders)

The following are intentionally shown as "coming in a future update" empty states rather than fabricated data, and must not be presented as working features:

- **Project Detail → Discussion tab** — no `Comment`-on-`Project` schema or endpoint exists.
- **Project Detail → Files tab** — no per-project file-storage schema or endpoint exists.
- **Audit Logs** (`audit-logs` view, Admin-only nav item) — no audit-log schema or endpoint exists.
- **Password reset via email** — `POST /api/auth/forgot-password` always returns a generic success message without sending anything (no SMTP backend); only in-session password *change* is real.
- **Department create/edit** — no such endpoint exists; the directory is read-only from the API's perspective.

---

## 8. Folder Structure

```
Projectflow/
├─ prisma/
│  └─ schema.prisma            # 17-model database schema (source of truth)
├─ db/custom.db                 # SQLite database file
├─ scripts/                     # seed.ts (demo data), seed-production.ts, postbuild.mjs
├─ public/uploads/               # user-uploaded chat attachments (server-generated filenames)
├─ download/                     # generated proposal .docx output
├─ mini-services/chat-service/   # optional, independent Socket.IO real-time server
├─ docs/                         # project documentation set
└─ src/
   ├─ app/
   │  ├─ api/                    # 34 Route Handler files — the entire backend
   │  │  ├─ auth/                # login, logout, me, forgot-password
   │  │  ├─ projects/            # projects + projects/[id]
   │  │  ├─ proposals/           # proposals, proposals/[id], proposals/generate
   │  │  ├─ submissions/         # weekly reports / defense requests / final reports
   │  │  ├─ meetings/, calendar/, notifications/, messages/, conversations/
   │  │  ├─ users/, departments/, contents/, comments/, follow/, gallery/, search/
   │  │  └─ analytics/, activities/, testimonials/, upload/, weather/, seed/
   │  ├─ layout.tsx               # root HTML shell, wraps children in ErrorBoundary + theme provider
   │  └─ page.tsx                 # the entire client SPA shell (view router)
   ├─ proxy.ts                    # Next.js 16 "proxy" file — session verification gate for /api/*
   ├─ components/
   │  ├─ app/                     # command palette, notification panel, marketing shell, footer
   │  ├─ portals/                 # user-portal/ + admin-portal/ shells, shared chrome
   │  ├─ ui/                      # 25 shadcn/Radix primitives
   │  ├─ views/                   # 30 page-level view components
   │  ├─ ui-shared.tsx            # cross-view shared building blocks
   │  ├─ error-boundary.tsx       # app-wide render-error fallback
   │  └─ theme-provider.tsx
   ├─ hooks/                      # use-fetch.ts, use-audio-recorder.ts
   └─ lib/                        # store.ts, db.ts, session.ts, auth-server.ts, password.ts,
                                   # rate-limit.ts, notify.ts, utils.ts, socket.ts, constants.ts,
                                   # firebase.ts / firebase-admin.ts (scaffolded, unused)
```

### 8.1 Frontend Folder Tree

`src/app/page.tsx` + `src/app/layout.tsx` (shell) → `src/components/{portals,views,app,ui,ui-shared.tsx}` (presentation) → `src/hooks` (data fetching) → `src/lib/store.ts` (state).

### 8.2 Backend Folder Tree

`src/app/api/**/route.ts` (handlers) → `src/lib/{auth-server,session,password,rate-limit,notify}.ts` (cross-cutting services) → `src/lib/db.ts` (Prisma singleton) → `prisma/schema.prisma` (schema) → `db/custom.db` (data).

### 8.3 Key Directories Explained

- **`src/proxy.ts`** — the single security choke point for every API request; without it, no route would have a verified identity to check against.
- **`src/lib/`** — every piece of logic shared across more than one route or view lives here (auth, notifications, JSON parsing, rate limiting) rather than being copy-pasted per route.
- **`src/components/ui-shared.tsx`** — the designated home for new cross-view UI logic, one layer above the generic shadcn primitives in `ui/`.
- **`mini-services/chat-service/`** — deliberately isolated from the main app; it can be deployed, scaled, or omitted independently without touching the Next.js codebase.

---

## 9. Security

### 9.1 Authentication

- `POST /api/auth/login` rate-limits by client IP (10 attempts/minute) before even checking credentials, blunting brute-force/credential-stuffing attempts.
- On success, `src/lib/session.ts` issues an **HS256 JWT** (via `jose`) containing the user id and role, set as an **httpOnly**, `sameSite: 'lax'` cookie (`secure` in production), expiring in 1 day by default or 30 days with "remember me."
- `GET /api/auth/me` independently re-verifies the cookie server-side (never trusts a client-supplied identity) so the SPA can reconcile its persisted `localStorage` user against a real, current session on every app load.
- In production, `session.ts` **refuses to start** if `SESSION_SECRET` is unset, rather than silently falling back to the well-known development secret.

### 9.2 Authorization

- **Client-side**: `canAccess(role, view)` / `ROLE_VIEWS` (`src/lib/store.ts`) gate which views and navigation items render for the logged-in role.
- **Server-side**: `src/proxy.ts` runs on every `/api/*` request, verifies the session cookie, discards any client-supplied `x-user-id`/`x-user-role` header, and re-attaches server-verified equivalents. It rejects any mutating request (`POST`/`PUT`/`PATCH`/`DELETE`) with **401** if no valid session exists — before the request ever reaches a route handler.
- `src/lib/auth-server.ts::requireRole()` is then applied **inside the large majority of route handlers**, verified directly across the codebase to cover: `projects` (create — any role; edit — Supervisor/Admin; delete — Admin), `users` (create — Admin; supervisor assignment — Admin), `users/[id]/profile` (self or Admin, with a real ownership check), `contents` (create — Admin), `submissions` (create — Student; approve/reject — Supervisor/Admin, plus a check that a Supervisor may only act on submissions actually routed to them), `proposals`/`proposals/[id]` (role- **and** stage-gated at every transition), `meetings`/`meetings/[id]`, `calendar` (owner-or-Admin for mutation; Admin-only for `GLOBAL` visibility, enforced in the handler, not just the UI), `comments`, `messages`, `conversations`, `follow`, `upload`, and `analytics`.
- Read-only, directory-style endpoints (`departments`, `gallery`, `search`, `testimonials`, `contents/[id]`, `weather`) intentionally require no session, consistent with their role as public/shared browsing content.

### 9.3 Password Protection

- `src/lib/password.ts`: `scryptSync` with a random 16-byte salt, 64-byte derived key, stored as `"salt:hash"` hex; verification via `timingSafeEqual` (constant-time, avoiding timing side-channels).
- The `password` field is never returned by any API response (`omit: { password: true }` on every user-returning query except the login route's own internal lookup).
- Self-service password change requires proving the current password (unless an Admin is resetting someone else's).

### 9.4 Validation

- Applied per-route, inline, by hand (not schema-driven — `zod` is installed but unused). Required fields, enum-shaped values (`status`), and numeric ranges (`progress` 0–100) are checked before writes.
- Foreign-key-shaped input (`supervisorId`, `departmentId`) is existence-checked against real rows on the routes that accept it (`projects`, `comments`), rejecting bad references with `400` rather than silently storing an orphaned id.

### 9.5 Security Measures Implemented

| Measure | Detail |
|---|---|
| Session cookie | httpOnly, `sameSite: lax`, `secure` in production — blocks classic form-based CSRF (cross-site requests don't carry the cookie) |
| Rate limiting | In-memory fixed-window limiter on login (10/min/IP); single-instance only, not distributed |
| File upload | 22-extension allowlist, 50MB size cap, non-empty check, `multipart/form-data` content-type check, server-generated `randomUUID()` filenames (the client's original filename is never used for storage) |
| SQL injection | Not a practical risk — every query goes through Prisma's parameterized query builder; no raw SQL concatenation anywhere in `src/` |
| XSS | React's default JSX escaping covers virtually all rendered content; the only `dangerouslySetInnerHTML` use is in the third-party shadcn `chart.tsx` primitive, injecting a developer-defined CSS config, not user text |
| HTTP security headers | `next.config.ts` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy`, and `Strict-Transport-Security` (HSTS) on every response |
| Secrets | `SESSION_SECRET` (JWT signing key) and `DATABASE_URL`; `.env` is git-ignored |

### 9.6 Honest Gaps

- **No CSRF token.** `sameSite=lax` mitigates the classic vector, but there is no dedicated anti-CSRF token as defense-in-depth.
- **Rate limiting is in-memory and per-process** — it resets on restart and does not coordinate across multiple instances.
- **No file content/virus scanning** on uploads.
- **No server-side session store/revocation** — the JWT is self-contained and stateless; there is no "log out all devices" or forced server-side invalidation before natural expiry.
- **Not every mutating-by-id route existence-checks before acting** (e.g. a handful of calendar/notification single-id actions could surface a generic 500 instead of a clean 404 on a bad id) — low practical risk since ids in the UI always come from a real fetched list.

---

## 10. Data Flow

### 10.1 Login Flow

```mermaid
sequenceDiagram
    participant U as User (browser)
    participant L as LoginView
    participant API as POST /api/auth/login
    participant DB as SQLite (User table)
    participant S as Zustand store + localStorage

    U->>L: Enter email + password, submit
    L->>API: POST { email, password, rememberMe? }
    API->>API: rateLimit(ip) — 10/min
    alt too many attempts
        API-->>L: 429 Too Many Requests
    else
        API->>DB: findUnique({ email })
        API->>API: verifyPassword() — scrypt + timingSafeEqual
        alt invalid credentials
            API-->>L: 401 { error }
        else role not STUDENT/SUPERVISOR/ADMIN
            API-->>L: 403 { error }
        else success
            API->>API: createSessionToken() — sign JWT
            API-->>L: 200 { user }, Set-Cookie: rupp_session (httpOnly)
            L->>S: login(user) — view = homeViewForRole(role)
        end
    end
```

### 10.2 Project Management Flow

```mermaid
sequenceDiagram
    participant V as ProjectFormDialog
    participant API as /api/projects[/[id]]
    participant DB as Prisma → SQLite

    V->>V: inline field validation
    V->>API: POST (create) or PUT (edit)
    API->>API: requireRole() — Supervisor/Admin for edit
    API->>DB: check supervisorId / departmentId exist
    API->>DB: check for duplicate title
    alt any check fails
        API-->>V: 400/409 { error }
    else
        API->>DB: create/update Project
        API-->>V: 200/201 { item }
        V->>V: toast.success(), refetch()
    end
```

### 10.3 Meeting Flow

```mermaid
sequenceDiagram
    participant V as MeetingsView / MeetingDetailView
    participant API as /api/meetings[/[id]]
    participant DB as Prisma → SQLite

    V->>API: POST /api/meetings { title, date, duration, location }
    API->>DB: create Meeting (status = SCHEDULED)
    API-->>V: 201 { item }
    Note over V: Later, from Meeting Detail
    V->>API: PUT /api/meetings/[id] { notes, actionItems, status }
    API->>API: requireRole() — Supervisor/Admin for status changes
    API->>DB: update Meeting
    API-->>V: 200 { item }
```

### 10.4 Approval Flow (Submission / Proposal Review)

```mermaid
flowchart TD
    A["Student submits weekly report<br/>POST /api/submissions"] --> B["Submission: status = PENDING<br/>routed to project's real supervisorId"]
    B --> C["Appears in Supervisor's Review Queue<br/>GET /api/submissions?supervisorId=...&status=PENDING"]
    C --> D{"Supervisor decision<br/>PATCH /api/submissions"}
    D -->|APPROVE| E["status = APPROVED<br/>notify(student), logActivity()"]
    D -->|REJECT| F["status = CHANGES_REQUESTED<br/>feedback stored, notify(student)"]

    G["Student proposal: DRAFT"] --> H["SUBMIT → SUBMITTED/SUPERVISOR_REVIEW"]
    H --> I{"Supervisor decision"}
    I -->|APPROVE| J["stage = ADMIN_REVIEW"]
    I -->|REJECT| K["stage = REJECTED"]
    J --> L{"Admin decision"}
    L -->|APPROVE| M["stage = APPROVED"]
    L -->|REJECT| K
    H -.->|every transition| N["ProposalReview row appended<br/>(immutable audit trail)"]
    I -.-> N
    L -.-> N
```

---

## 11. Design Patterns

| Pattern | Where Used | Why Chosen |
|---|---|---|
| **Singleton** | Prisma Client (`src/lib/db.ts`) | Avoids exhausting database connections during Next.js dev hot-reload; standard Next.js + Prisma convention |
| **Unidirectional data flow / Flux-like store** | Zustand (`src/lib/store.ts`) | A single flat store with explicit actions gives predictable state transitions with far less boilerplate than Redux, appropriate for one global store rather than many independent slices |
| **Gateway / edge-middleware (Proxy pattern)** | `src/proxy.ts` | Centralizes session verification and identity-header stamping in one place rather than repeating cookie-parsing logic in every route handler |
| **Guard clause / fail-fast authorization** | `requireRole()` returning either an identity or a ready `NextResponse` | Lets every route handler enforce authorization in one line (`if (!isServerIdentity(identity)) return identity`) without a shared middleware framework |
| **Layered UI composition** | `views/*` → `ui-shared.tsx` → `ui/*` | Keeps generic, unstyled primitives (`ui/`) separate from app-specific shared components (`ui-shared.tsx`) separate from page-level assembly (`views/`), so new shared logic has one obvious home |
| **State machine** | `Proposal.stage` + `ProposalReview` audit log | Models a real multi-party approval process as explicit, role-gated transitions with an append-only history, rather than a single mutable status flag |
| **Graceful degradation** | `socket.ts` / messaging | The optional real-time layer is feature-detected (`NEXT_PUBLIC_CHAT_URL` set or not); the same UI works over plain HTTP if the companion service is absent, rather than the feature hard-failing |
| **Repository-less direct data access** | Route handlers call Prisma directly | No repository/DAO abstraction layer was introduced — deliberately, since a single ORM (Prisma) already provides a clean, parameterized query API, and an extra abstraction layer would add indirection without a corresponding benefit at this project's scale |

These choices consistently favor **simplicity and low operational overhead appropriate to a single-team, timeline-bound university project** over patterns (message queues, repository layers, a dedicated auth provider, a networked database) that would matter more at a larger scale — a tradeoff made explicitly and revisited in §13.

---

## 12. Deployment

### 12.1 Development Environment

```bash
bun install
bun run db:generate    # generate Prisma Client
bun run db:push        # push schema.prisma to db/custom.db
bun run db:seed        # demo dataset + RUPP demo accounts
bun run dev            # next dev -p 3000 (Turbopack)
```

Required environment variables (`.env`, git-ignored): `DATABASE_URL` (relative SQLite path) and, for production, `SESSION_SECRET`.

### 12.2 Production Deployment Process

```mermaid
graph TB
    subgraph Build["bun run build"]
        NB["next build --> .next/standalone"]
        Copy["postbuild.mjs copies .next/static + public/ into .next/standalone/"]
    end
    subgraph Run["bun run start"]
        Server["NODE_ENV=production bun .next/standalone/server.js"]
    end
    subgraph FS["Persistent filesystem (required)"]
        DB[("db/custom.db")]
        UP["public/uploads/"]
        DL["download/"]
    end

    NB --> Copy --> Server
    Server --> DB
    Server --> UP
    Server --> DL
```

- `next.config.ts` sets `output: "standalone"` — the app builds to a self-contained Node/Bun server bundle, not a serverless-function-per-route deployment.
- A production build fails loudly on real TypeScript errors (no `ignoreBuildErrors` escape hatch).

### 12.3 Infrastructure

- **Target model**: a single host/VM/container running one Node/Bun process on port 3000, with **persistent disk** for `db/custom.db`, `public/uploads/`, and `download/` — data and uploaded files are lost on any redeploy to an ephemeral filesystem.
- **Not currently Vercel-compatible as-is**: Vercel's serverless, ephemeral-filesystem model cannot durably serve a local SQLite file or local upload directory. Migrating there would require moving to a networked database (e.g. Postgres) and external object storage first.
- **Optional companion service**: `mini-services/chat-service` (Socket.IO, port 3001) may run on the same host or a separate one; it is entirely optional — messaging degrades to plain HTTP without it.
- **External network dependencies**: `api.open-meteo.com` (weather widget, with a hardcoded fallback payload on failure), `api.dicebear.com` and `images.unsplash.com` (seed-data imagery). No payment processor, email/SMS provider, or third-party auth provider is integrated.

---

## 13. Limitations

### 13.1 Current Limitations

- **Authorization coverage, while broad, is not formally proven exhaustive.** Server-side `requireRole()`/ownership checks were verified across every mutating route inspected in this dossier, but a handful of narrow by-id mutation paths do not existence-check before acting (see §9.6), and this has not been exercised by an automated test suite.
- **In-memory, single-process rate limiting** — does not coordinate across multiple server instances and resets on restart.
- **SQLite is single-writer** and not intended for high write concurrency or multi-instance deployment.
- **No relational integrity at the database level** for the large majority of cross-model references — correctness depends on each route's own existence checks.
- **No automated test suite.** All verification has been manual/click-through testing; there is no regression safety net.
- **No CSRF token**, relying on `sameSite=lax` alone.
- **No password-reset email flow** — a genuinely forgotten password requires direct database intervention.
- **The Admin Panel's System tab shows illustrative/static platform-health figures**, not a real monitoring backend.

### 13.2 Known Constraints

- **Deployment requires persistent disk** — incompatible with an unmodified serverless/ephemeral host.
- **Single-institution design** — no multi-tenant support; seed data and domain modeling assume one university.
- **No video-conferencing integration** — Meetings schedules and records meetings but does not host them.
- **No native mobile application** — responsive web only.
- **`next-auth`, `firebase`, `firebase-admin`, and `zod`** remain listed dependencies with no functional role in the shipped application — a maintenance/clarity cost, not a runtime risk.
- **Project Detail's Discussion/Files tabs and the Audit Logs page are honest, explicitly-labeled placeholders**, not partially-working features.

---

## 14. Defense Preparation

### 20 Likely Examiner Questions with Model Answers

**1. Why did you choose Next.js instead of a separate frontend/backend stack?**
Next.js's App Router lets the UI and the JSON API (~34 Route Handlers under `src/app/api`) live in one deployable project — one install, one dev server, one build, one deploy target. For a small team on a fixed timeline, this significantly reduces operational surface area compared to maintaining two separate services and their own deployment pipelines.

**2. Why SQLite instead of MySQL or PostgreSQL?**
SQLite requires zero external infrastructure — `bun run db:push` against a local file produces a fully working database, which matters for graders cloning and running the project with minimal setup. The seed data (a few dozen users, projects, and messages) is well within SQLite's comfortable operating range. The accepted tradeoff — single-writer concurrency and no native multi-instance support — is explicitly documented, and the migration path to Postgres/MySQL is a `datasource.provider` change plus a `DATABASE_URL` update, since all queries already go through Prisma's abstraction.

**3. How is user authentication implemented, and is it secure?**
A custom credential check: `POST /api/auth/login` verifies the submitted password against a `scrypt`-hashed, per-user-salted value using a constant-time comparison, then issues a signed HS256 JWT as an httpOnly, `sameSite=lax` cookie. The password itself is never returned in any API response. Brute-force attempts are throttled by a per-IP rate limiter before the password check even runs.

**4. Is there a real server-side session, or is login just client-side state?**
There is a real, server-verified session. `src/proxy.ts` runs on every API request, cryptographically verifies the JWT cookie, and only then attaches a trustworthy identity for route handlers to use — a client cannot forge `x-user-id`/`x-user-role` headers, because the proxy strips any client-supplied values before re-attaching its own verified ones.

**5. How is authorization (role-based access control) enforced?**
Two layers: client-side, `canAccess(role, view)` hides navigation the current role shouldn't see; server-side, `requireRole()` in `src/lib/auth-server.ts` is applied inside the large majority of route handlers (projects, users, submissions, proposals, meetings, calendar, comments, messages, follow, uploads, analytics, and more), rejecting the wrong role with 403 or a missing session with 401.

**6. What happens if a student tries to call a supervisor-only API directly, bypassing the UI?**
For the routes verified in this dossier, the call is rejected server-side. For example, `PATCH /api/submissions` requires `SUPERVISOR` or `ADMIN` via `requireRole()`, and further checks that a supervisor may only act on submissions actually routed to them — a direct API call from a student's session, or from a different supervisor's session, is rejected regardless of what the UI would have shown.

**7. How does the proposal approval workflow work?**
A `Proposal` moves through a fixed sequence of stages — `DRAFT → SUBMITTED → SUPERVISOR_REVIEW → ADMIN_REVIEW → APPROVED | REJECTED`. Each transition is both role-gated (only the right actor for that stage can move it) and recorded as an immutable `ProposalReview` row, so the full review history is a direct database read, not reconstructed from the proposal's current state alone.

**8. Why do most database relationships use plain string columns instead of Prisma relations?**
It's a deliberate scale-appropriate tradeoff: introducing a `@relation` for every reference would add schema and query complexity without a corresponding benefit for a dataset of this size. Instead, referential integrity is enforced at the API layer via explicit existence checks (e.g. a `supervisorId` is verified against a real `User` row before a project is created). The one place a real relation was worth it — `ProposalReview → Proposal` with cascade delete — is where an unbroken, orderable audit history genuinely mattered.

**9. How is client-side state managed, and why Zustand over Redux or Context?**
A single Zustand store (`src/lib/store.ts`) holds navigation, auth, theme, and UI toggle state as one flat object with explicit action functions. It was chosen for its minimal boilerplate relative to Redux and its built-in `persist` middleware, which is used to save only a deliberately small subset (`theme`, `widgets`, `hiddenWidgets`, `favourites`, `user`) to `localStorage`.

**10. Why is there no page-based routing — isn't that unusual for a Next.js app?**
The app is architected as a single-page client application: one root route renders whichever "view" the Zustand store currently points to. This was a deliberate simplicity tradeoff to build a role-based dashboard quickly, at the cost of some Next.js benefits (URL-shareable deep links, automatic per-route code splitting) that weren't priorities for this project's scope.

**11. How does file upload security work?**
`POST /api/upload` enforces a 22-extension allowlist, a 50MB size cap, a non-empty check, and a `multipart/form-data` content-type check — all server-side, not just in the client. Every file is stored under a freshly generated UUID filename; the client's original filename is never trusted for storage, which prevents path-traversal or filename-collision attacks.

**12. Is the application vulnerable to SQL injection?**
No — every database access goes through Prisma Client's parameterized query builder. There is no raw SQL string concatenation anywhere in the codebase, including in the search endpoint, which uses Prisma's `contains` filter rather than a hand-built query string.

**13. How do you handle passwords — could they leak in an API response?**
Passwords are hashed with `scrypt` (a random per-user salt, a 64-byte derived key) and compared with a constant-time function to prevent timing attacks. Every Prisma query capable of returning a `User` row explicitly `omit`s the password field, so it is never present in any API response body.

**14. What is the real-time messaging architecture, and what happens if the real-time service is down?**
An optional, independent Socket.IO microservice (`mini-services/chat-service`) provides live message delivery when configured. The client feature-detects its availability via an environment variable; if it's absent or unreachable, messaging transparently falls back to plain HTTP `POST /api/messages` calls, so the feature degrades gracefully rather than breaking.

**15. What are the biggest known limitations of this system, and why weren't they fixed?**
The most significant are: reliance on SQLite (a scale tradeoff, not a defect), no automated test suite (a time/priority tradeoff for a coursework timeline), and a handful of narrow by-id mutation paths that don't existence-check before acting. Each is a deliberate, disclosed tradeoff appropriate to the project's scope rather than an oversight — see §13 for the full list.

**16. How would you scale this system for real multi-institution use?**
Three changes, in priority order: (1) migrate SQLite to a networked database (Postgres/MySQL) — a `datasource.provider`/`DATABASE_URL` change plus re-running `prisma db push`, since all queries already go through Prisma; (2) move local-disk uploads/generated documents to object storage (e.g. S3) so the app can run on ephemeral compute; (3) introduce genuine multi-tenancy in the schema (currently modeled for one institution).

**17. Why does the Analytics dashboard's data matter for the FYP defense — is it real?**
Yes — every figure (the activity heatmap, weekly activity bars, monthly submission/approval trend, project status distribution, and department distribution) is computed directly from the `Activity`, `Submission`, `Project`, and `Department` tables at request time; no synthetic or placeholder values are blended in.

**18. What is the "portal split" between Student/Supervisor and Admin?**
Purely presentational. `page.tsx` selects `UserPortalShell` or `AdminPortalShell` based on the logged-in role's chrome (sidebar/topbar branding), but both wrap the exact same `views/*` components, the same navigation function, and the same API routes — there is no separate access model behind it.

**19. What would you prioritize if you had more time before a real deployment?**
A full sweep to close the remaining narrow by-id existence-check gaps, an automated test suite (currently zero coverage), a distributed rate limiter if deployed across multiple instances, and — only if moving beyond a single-institution demo — the database/storage migration described in Q16.

**20. How did you verify the accuracy of this documentation?**
Every claim in this dossier was checked directly against the current source files (`prisma/schema.prisma`, every `route.ts` under `src/app/api`, `src/lib/*`, `src/proxy.ts`, and the relevant view/component files) rather than taken from a prior specification or design intent — including catching and correcting cases where earlier internal documentation had fallen behind the actual, since-hardened implementation (for example, authorization coverage and the Analytics endpoint's data purity are both more complete in the current code than earlier docs described).

---

## 15. Summary Table

| Category | Item | Benefit |
|---|---|---|
| **Technology** | Next.js 16 + React 19 + TypeScript | Single deployable unit, type-safe end-to-end, fast dev iteration via Turbopack |
| **Technology** | Prisma 6 + SQLite | Zero-infrastructure database with a parameterized query layer (SQL-injection-safe by construction) |
| **Technology** | Zustand | Minimal-boilerplate, predictable client state with selective `localStorage` persistence |
| **Technology** | jose + Node `crypto` | Real, dependency-light session and password security without a third-party auth provider |
| **Technology** | Tailwind CSS v4 + shadcn/ui | Accessible, consistent UI without hand-rolling ARIA behavior |
| **Feature** | Multi-stage Proposal workflow | Structured, auditable approval process replacing ad hoc email threads |
| **Feature** | Server-enforced Review Queue | A supervisor's queue is both convenient and access-controlled, not just visually filtered |
| **Feature** | Real-data Analytics | Decisions and demonstrations are backed by actual database aggregates, not illustrative placeholders |
| **Feature** | Graceful-degradation messaging | Core communication works with or without the optional real-time layer |
| **Feature** | Role-scoped notifications | Personal feeds and global broadcasts coexist without cross-user leakage |
| **Benefit** | Single-repo, single-process architecture | Simple to clone, build, and grade — one `bun install`, one `bun run dev` |
| **Benefit** | Server-verified sessions + broad RBAC | Meaningful security boundary between roles, not merely a UI convention |
| **Benefit** | Honest, verified documentation | Every capability claim in this dossier traces to a specific, inspected source file |

---

*End of Technical Dossier. Prepared from direct source-code inspection of the ProjectFlow repository.*
