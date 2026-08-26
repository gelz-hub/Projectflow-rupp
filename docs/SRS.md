# ProjectFlow — Software Requirements Specification (SRS)

> **This SRS describes ProjectFlow as it actually exists** — every functional requirement, non-functional requirement, and user story below is verified against the real implementation (cross-referenced with `API_GUIDE.md`, `DATABASE_GUIDE.md`, `PERMISSIONS.md`, `FEATURE_MATRIX.md`, and `SECURITY.md`), not a pre-development wishlist. Where a requirement is only partially met or is an honest limitation, this document says so explicitly, consistent with every other file in `docs/`.
>
> **⚠️ Important discrepancy found while writing this document**: the project already contains a proposal-document generator (`scripts/generate-proposal.js`, producing the `.docx` downloaded via the Dashboard's "Proposal" button) that describes a **different, pre-implementation technology stack** — Firebase Authentication, Firebase Firestore, Firebase Storage, MySQL, a separate React.js + Node.js/Express.js backend, Bootstrap 5, and Vercel deployment. **None of this matches what was actually built** (custom scrypt-hashed authentication, SQLite via Prisma, a single Next.js full-stack application, Tailwind CSS v4 + shadcn/ui, and a deployment model that is explicitly *not* Vercel-compatible without migration — see `DEPLOYMENT.md` §7 and `DECISIONS.md`). That generated document appears to be an early, aspirational proposal template that was never updated after the real architecture decisions were made. **This SRS is written from the real implementation and should be treated as authoritative over that generated document.** If a printable proposal document is needed for submission, `scripts/generate-proposal.js` should be updated to match this SRS (or regenerated from it) — flagged here rather than silently left to contradict the rest of `docs/`.

---

## 1. Problem Statement

The Final Year Project (FYP) process at the Royal University of Phnom Penh (RUPP) — as at most universities — spans proposal submission, ongoing supervision, periodic progress reporting, and eventual defense. Managed without a dedicated system, this process typically relies on a fragmented mix of email, spreadsheets, paper forms, and in-person meetings, which creates several concrete problems:

- **No single source of truth.** A student's project status, a supervisor's list of pending reviews, and a department's overall project counts each live in separate, disconnected records (or nowhere at all), with no way to cross-check them against each other.
- **No structured feedback loop.** A student submitting progress and a supervisor reviewing it happens over email or in person, with no persistent, timestamped record of what was submitted, when, and what the outcome was.
- **No centralized visibility for administrators.** Faculty-level and university-level oversight (how many active projects, which are overdue, which supervisors have a backlog) requires manually compiling information that individual supervisors and students hold separately.
- **No integrated communication, scheduling, or knowledge-sharing.** Meeting coordination, calendar management, and general project-related discussion happen across whatever tools each student/supervisor pair happens to use, with no institutional consistency.

**ProjectFlow addresses this by providing one web application where the entire FYP lifecycle — project creation, supervision assignment, weekly reporting, review and approval, meeting scheduling, and institutional oversight — happens in a single, role-aware system with one underlying database.**

## 2. Objectives

The following objectives reflect what the system was actually built to achieve, each cross-referenced to the part of the implementation that delivers it:

1. **Centralize final-year project tracking** in one system that every role (Student, Supervisor, Administrator) can see into, replacing the email/spreadsheet/paper-form status quo. *(Delivered by: the Projects module — full CRUD via `POST/PUT/DELETE /api/projects[/[id]]`, with grid and Kanban views.)*
2. **Provide role-appropriate views and permissions** for three distinct user types, so each role sees only what's relevant to it. *(Delivered by: `canAccess()`/`ROLE_VIEWS` in `src/lib/store.ts` — see `PERMISSIONS.md` for the important caveat that this enforcement is client-side only, not server-verified.)*
3. **Close the student → supervisor feedback loop** with a structured, persistent workflow rather than an email thread. *(Delivered by: the `Submission` model and the Review Queue — `POST /api/submissions` to submit, `PATCH /api/submissions` to approve/request changes.)*
4. **Give supervisors a lightweight, centralized queue** of everything awaiting their attention, instead of them having to track it manually. *(Delivered by: `GET /api/submissions?supervisorId=...&status=PENDING` and the Review Queue view.)*
5. **Give administrators platform-wide visibility** into users, faculties, and content without manually compiling reports. *(Delivered by: the Admin Panel, `GET /api/users`, `GET /api/departments`.)*
6. **Support scheduling and coordination** (meetings, personal and institution-wide calendar events) within the same platform. *(Delivered by: the Meetings and Calendar modules.)*
7. **Provide data-driven insight into project and platform activity** via a real analytics dashboard. *(Delivered by: `GET /api/analytics` — see the honesty note in §4/Non-Functional Requirements about the weekly/monthly charts' real-plus-synthetic-baseline blend.)*
8. **Work usably on any device**, since many students' primary computing device is a phone. *(Delivered by: a responsive layout verified via 135 automated overflow checks across Mobile/Tablet/Laptop/Desktop breakpoints for all three roles, with zero horizontal-scroll bugs found — see `PROJECTFLOW_ROADMAP.md`.)*

## 3. Scope

### 3.1 In Scope (implemented and working)

- User authentication (custom credential check, scrypt-hashed passwords) for three roles: Student, Supervisor, Administrator.
- Role-specific dashboards, navigation, and quick actions.
- Full project lifecycle management: create, edit, delete, status/progress tracking, team membership, supervisor assignment.
- Weekly report / proposal / defense-request submission and supervisor review (approve / request changes).
- Supervisor roster management ("My Students") and student project self-service ("My Projects").
- Meeting scheduling, notes, and action items.
- A combined personal + institutional calendar (month/week/day/agenda views), including admin-only global events.
- Direct messaging (text, voice notes, file attachments up to 50MB), with an optional real-time layer that degrades gracefully to plain HTTP if unavailable.
- A notification center (read/archive/clear, filterable) — **with the caveat that it is currently a single global feed, not scoped per recipient** (see §4 and `KNOWN_ISSUES.md`).
- An analytics dashboard (activity heatmap, submission trends, status/department distribution).
- Department and student/faculty directories with search.
- A news/announcements/events content hub with comments, and a photo gallery.
- A follow/social graph between users.
- An admin panel with platform-wide user/faculty/content overview.
- On-demand generation and download of a `.docx` project-proposal document.
- Verified responsive design across Mobile/Tablet/Laptop/Desktop.

### 3.2 Out of Scope (deliberately not built)

- Video conferencing / live meeting integration (Zoom, Google Meet, or otherwise) — the Meetings module schedules and records meetings but does not host them.
- A native mobile application — the system is a responsive web application only.
- Integration with any external Student Information System (SIS) or Learning Management System (LMS).
- Automated plagiarism detection for submitted reports.
- Any payment or financial transaction functionality.
- Per-project file storage and per-project discussion threads — the Project Detail page's Files and Discussion tabs are honest "coming in a future update" placeholders, not built features (see `FEATURE_MATRIX.md`).
- A dedicated Settings page / broader self-service account management beyond the single "Edit Profile" dialog.
- Multi-institution / multi-tenant support — the system and its seed data are specific to a single institution (RUPP).

### 3.3 Limitations (honest, carried from `KNOWN_ISSUES.md`)

- **No server-verified session exists.** All role-based access control is enforced client-side; no API route independently verifies the caller's identity or role. This is the single most significant limitation of the current system and the top item for any future hardening effort (see `SECURITY.md`).
- The notification feed is global/unscoped across all users, not per-recipient.
- Several list-fetching routes (`analytics`, `users/[id]`, `conversations`) load full tables and filter in application code rather than filtering at the database level — acceptable at the current demo-data scale, a real constraint at larger scale.
- No automated test suite exists; all verification has been manual/agent-driven (see `TESTING_GUIDE.md`).

## 4. Functional Requirements

Each requirement below reflects an actually-implemented behavior, with its backing API route(s) for traceability (full detail in `API_GUIDE.md`).

| ID | Requirement | Status |
|---|---|---|
| FR-01 | The system shall authenticate a user by email and password, verifying the password against a securely hashed value (scrypt, salted, constant-time compared). | ✅ Implemented (`POST /api/auth/login`) |
| FR-02 | The system shall restrict login to users whose role is Student, Supervisor, or Administrator; other roles (e.g. Faculty) shall be rejected at login. | ✅ Implemented (403 response for disallowed roles) |
| FR-03 | The system shall present a role-appropriate set of navigable views and hide views not relevant to the logged-in user's role. | ✅ Implemented client-side (`canAccess`/`ROLE_VIEWS`) — **not** independently re-verified server-side; see Non-Functional Requirements |
| FR-04 | The system shall allow creation of a project with a title, description, deadline, and a supervisor selected from real user accounts, validating that the deadline is a real date and the supervisor exists before saving. | ✅ Implemented (`POST /api/projects`) |
| FR-05 | The system shall allow editing of an existing project's title, description, cover image, deadline, status, progress, supervisor, department, team members, and tags, with the same validation as creation. | ✅ Implemented (`PUT /api/projects/[id]`) |
| FR-06 | The system shall allow deletion of a project, gated behind an explicit confirmation dialog. | ✅ Implemented (`DELETE /api/projects/[id]`) |
| FR-07 | The system shall allow a student to submit a weekly report against a project they are a team member of, addressed to that project's actual assigned supervisor. | ✅ Implemented (`POST /api/submissions`) |
| FR-08 | The system shall allow a supervisor to view all pending submissions addressed to them and to approve or request changes on each, with an optional feedback message. | ✅ Implemented (`GET`/`PATCH /api/submissions`) |
| FR-09 | The system shall allow a supervisor to view the roster of students assigned to them and the projects those students are working on. | ✅ Implemented ("My Students", filtered by `User.supervisorId`) |
| FR-10 | The system shall allow scheduling of a meeting with a title, date, duration, and location, and allow saving free-text notes and toggling checklist-style action items against an existing meeting. | ✅ Implemented (`POST /api/meetings`, `PUT /api/meetings/[id]`) |
| FR-11 | The system shall allow creation, editing, and deletion of personal calendar events, and shall display institution-wide global events (creatable only through the Administrator role's interface) alongside personal events. | ✅ Implemented (`POST`/`PUT`/`DELETE /api/calendar`) — the "Administrator only" restriction on creating global events is enforced in the UI, not independently by the API itself |
| FR-12 | The system shall support sending and receiving direct messages, including plain text, recorded voice notes, and file attachments up to 50MB, with server-side validation of file type and size. | ✅ Implemented (`POST /api/messages`, `POST /api/upload`) |
| FR-13 | The system shall allow a user to follow and unfollow another user, and shall display follower/following counts on profiles. | ✅ Implemented (`POST /api/follow/[targetId]`, `POST /api/follow/[targetId]/unfollow`) |
| FR-14 | The system shall allow posting comments (and single-level replies) on news/content articles, validating that the comment body is non-empty and that the target article exists. | ✅ Implemented (`POST /api/comments`) |
| FR-15 | The system shall display a notification feed with the ability to mark items read, archive them, or clear them, filterable by read/unread/mentions/system. | ✅ Implemented (`GET`/`PATCH /api/notifications`) — **not** scoped per recipient; see Limitations |
| FR-16 | The system shall display an analytics dashboard showing real aggregated activity, submission, and review counts, alongside project status and department distributions. | ✅ Implemented (`GET /api/analytics`) — the weekly/monthly trend figures specifically are blended with a synthetic baseline for visual fullness, not pure real counts; see Non-Functional Requirements |
| FR-17 | The system shall allow an administrator to view platform-wide user counts and a full cross-role user directory. | ✅ Implemented (Admin Panel, `GET /api/users`) |
| FR-18 | The system shall generate and allow download of a project-proposal document in `.docx` format on demand. | ✅ Implemented (`GET /api/proposals/generate`) |
| FR-19 | The system shall allow a user to edit their own profile (name, avatar, title, bio, location, social links, skills, languages). | ✅ Implemented (`PUT /api/users/[id]/profile`) — the UI only exposes this on a user's own profile; the underlying endpoint does not itself verify ownership (see Non-Functional Requirements) |
| FR-20 | The system shall provide a global search returning grouped results across students, projects, departments, faculty, and content. | ✅ Implemented (`GET /api/search`) |

## 5. Non-Functional Requirements

| ID | Category | Requirement / Actual State |
|---|---|---|
| NFR-01 | Security — Authentication | Passwords shall never be stored or compared in plaintext. **Met**: scrypt hashing with per-user salt, constant-time comparison (`src/lib/password.ts`). |
| NFR-02 | Security — Data exposure | The password field shall never be included in any API response. **Met**: verified `omit: { password: true }` on every user-returning query. |
| NFR-03 | Security — Authorization | *(Honest limitation, not fully met)* Role-based restrictions are enforced only on the client; no API route independently verifies the caller's role or identity server-side. This is the system's most significant non-functional gap — see `SECURITY.md` for full detail and `PROJECTFLOW_ROADMAP.md` for remediation priority. |
| NFR-04 | Security — Session | *(Honest limitation)* No server-verified session (cookie, JWT, or otherwise) exists. A logged-in state is held only in client-side storage. |
| NFR-05 | Security — Input validation | Required fields and referenced-id existence shall be validated server-side on state-changing requests. **Mostly met**: validated on the majority of routes (see `API_GUIDE.md` for the complete per-route breakdown); a small number of routes (e.g. `calendar` PUT/DELETE by id) do not yet existence-check before mutating. |
| NFR-06 | Security — File upload | Uploaded files shall be restricted by extension allowlist and size (50MB), and stored under server-generated filenames rather than client-supplied ones. **Met** (`POST /api/upload`). |
| NFR-07 | Performance | Common list views shall load without a full-table scan wherever practical. **Mostly met**: the large majority of list endpoints filter/paginate at the database level; three routes (`analytics`, `users/[id]`, `conversations`) currently load an unfiltered table and filter in application code — acceptable at current data volume, flagged for revisit at scale. |
| NFR-08 | Responsiveness | The application shall render correctly with no horizontal overflow at Mobile (~390px), Tablet (~768px), Laptop (~1366px), and Desktop (~1920px) widths. **Met and verified**: 135 automated overflow checks across all four breakpoints and all three roles found zero violations (see `PROJECTFLOW_ROADMAP.md`). |
| NFR-09 | Accessibility | Every icon-only interactive control shall have an accessible name (`aria-label`). **Mostly met**: this was the single most common defect class found across this project's audit history and has been fixed everywhere it was found; treated as an ongoing standard for new UI (see `PROJECTFLOW_RULES.md`). |
| NFR-10 | Data integrity | Foreign-key-shaped input (a supervisor, department, or content id supplied by the client) shall be verified to reference a real row before being used. **Mostly met** on the routes that have been hardened (`projects`, `comments`); not yet universal (see `API_GUIDE.md`). |
| NFR-11 | Data accuracy | Numbers displayed in the Analytics dashboard shall be real, database-derived figures. **Partially met**: the weekly/monthly submission-trend charts specifically blend real counts with a fixed synthetic baseline "so the chart isn't flat zero" — an honest, documented exception, not a hidden inaccuracy (see `KNOWN_ISSUES.md`). |
| NFR-12 | Build integrity | A production build shall fail if the codebase contains real TypeScript type errors, rather than silently ignoring them. **Met**: `next.config.ts`'s `ignoreBuildErrors` escape hatch was deliberately removed; `bunx next build` currently succeeds with full type-checking enabled. |
| NFR-13 | Maintainability | Cross-cutting logic (JSON-safe parsing, shared UI components) shall exist in one place rather than being duplicated per view. **Met**: consolidated during the pre-defense hardening pass (`parseJson` in `src/lib/utils.ts`, `AvatarStack` in `src/components/ui-shared.tsx`) after duplication was found across up to 11 files. |
| NFR-14 | Deployability | The application shall build to a self-contained, deployable output. **Met** for a persistent-disk host (`output: "standalone"`); **not met** for an unmodified ephemeral/serverless target (e.g. Vercel) without first migrating the SQLite database and local file storage elsewhere — see `DEPLOYMENT.md` §7. |
| NFR-15 | Browser compatibility | The application shall function correctly in current major browsers. **Partially verified**: automated QA in this project's history has used headless Chromium exclusively; Firefox/Safari-specific rendering (e.g. `backdrop-filter`/`oklch()` support for the "liquid glass" UI effects) has not been independently verified. |

## 6. User Stories

Grouped by role, each written against a real, working feature.

### Student
- *As a Student*, I want to log in with my university email and password, so that I can access my personalized dashboard.
- *As a Student*, I want to see the projects I'm working on in one place ("My Projects"), so that I don't have to track them manually.
- *As a Student*, I want to submit a weekly progress report against my project with one click, so that my supervisor is notified without me having to email them.
- *As a Student*, I want to see my project's deadline, progress, and status at a glance, so that I know how much time I have left.
- *As a Student*, I want to message my supervisor directly (including voice notes and file attachments), so that I can ask questions without leaving the platform.
- *As a Student*, I want to see my personal calendar alongside university-wide events (holidays, deadlines), so that I don't miss anything important.
- *As a Student*, I want to browse university news, department pages, and other students' profiles, so that I can stay informed and connect with peers.
- *As a Student*, I want to download a generated project-proposal document, so that I have a formatted starting point for my formal submission.

### Supervisor
- *As a Supervisor*, I want a single Review Queue of every pending submission addressed to me, so that I don't have to track down students individually.
- *As a Supervisor*, I want to approve a submission or request changes with optional feedback, so that the student immediately knows the outcome.
- *As a Supervisor*, I want to see the roster of students assigned to me ("My Students") and their project progress, so that I can identify who needs attention.
- *As a Supervisor*, I want to schedule meetings with my students and keep notes/action items against them, so that our discussions have a persistent record.
- *As a Supervisor*, I want to see analytics on submission and review activity, so that I can gauge overall progress across my students.

### Administrator
- *As an Administrator*, I want a platform-wide view of all registered users across every role, so that I can oversee the whole system from one place.
- *As an Administrator*, I want to see aggregate statistics (total users, faculties, students, staff), so that I have an at-a-glance picture of platform scale.
- *As an Administrator*, I want to create university-wide calendar events (e.g. semester breaks, holidays) that appear on every user's calendar, so that institutional dates are communicated once, centrally.
- *As an Administrator*, I want to browse the department/faculty directory alongside its students and projects, so that I can understand each department's activity.

### Cross-Role
- *As any user*, I want the interface to work as well on my phone as on a desktop, so that I can check my project status or approve a submission wherever I am.
- *As any user*, I want clear success/error feedback on every action I take, so that I always know whether something actually happened.
- *As any user*, I want a global search that finds students, projects, departments, and content in one query, so that I don't have to know which section something lives in.

## 7. Feasibility Study

### 7.1 Technical Feasibility
**Demonstrated, not merely projected** — the system is fully implemented and has been verified end-to-end against a real database across multiple independent audit passes (see `worklog.md`). The chosen stack (Next.js 16, TypeScript, Prisma + SQLite, Tailwind CSS v4 + shadcn/ui, Zustand) is mature, well-documented, and required no exotic tooling or infrastructure to stand up — `bun install` plus two Prisma commands produces a fully working local instance (see `ENVIRONMENT_SETUP.md`). The only technically unproven aspect going forward is scale: the current architecture (SQLite, no session layer, some full-table-scan queries) is verified correct at a university-course demo data volume, but would need the changes described in `PROJECTFLOW_ROADMAP.md`/`FUTURE_SCOPE.md` (networked database, real sessions, pagination) before a larger real-world rollout.

### 7.2 Economic Feasibility
**Very low cost.** The entire stack is open-source and free at the scale this system currently operates at: SQLite requires no database server or hosting fee, Next.js/Prisma/Tailwind/shadcn are all free and open-source, and the only paid-service dependencies of any kind are optional and free-tier-compatible (the weather widget calls a free public API; Unsplash/Dicebear image sources are free). No Firebase, no MySQL hosting, and no third-party auth provider fees are incurred, because none of those services are used (see `DECISIONS.md`). The main economic cost of any future evolution would be introducing a hosted networked database and object storage if the system needs to scale or move to serverless hosting (see `DEPLOYMENT.md` §7) — both have low-cost tiers suitable for a university-scale deployment.

### 7.3 Operational Feasibility
**Feasible for its intended scope (a single institution, RUPP, at university-course demo scale); not yet feasible for unattended production use with real, untrusted users.** The system is easy to operate day-to-day (no external services to keep running, a single local database file, straightforward seed/reset process — see `ENVIRONMENT_SETUP.md`), and the three-role model maps cleanly onto RUPP's actual academic supervision structure (see `DECISIONS.md`). The operational gap is security posture, not usability: because there is no server-verified session or server-side authorization (see `SECURITY.md`), the system should currently be operated only with trusted demo users, not opened to the public internet with real student data, until that gap is closed.

### 7.4 Schedule Feasibility
**Already delivered.** The system was built and then hardened through a documented sequence of audit passes (production-readiness, full QA sweep, responsive audit, pre-defense final review — see `worklog.md`), arriving at an estimated **92% completion** with a **9/10** final-presentation readiness score (see `PROJECTFLOW_ROADMAP.md`). The remaining ~8% consists of explicitly-scoped, honestly-labeled gaps (see §3.3 above), not unknown or unbounded remaining work — meaning the schedule risk for a university-defense submission is low: what's left is documented, not undiscovered.

## 8. Conclusion

ProjectFlow successfully delivers a working, end-to-end Final Year Project management platform for a single institution (RUPP): three role-aware experiences, a fully functional project lifecycle from creation through supervisor review, real-time-capable messaging, scheduling, analytics, and administrative oversight — all implemented against a real database and verified through repeated, independent audit passes rather than left as an unverified prototype.

The system's honesty about its own limitations is, deliberately, as much a part of this specification as its feature list: the absence of a server-verified session and authorization layer is the single most important thing a reader of this document should understand before considering any deployment beyond a trusted academic demonstration, and it is documented consistently across this SRS, `SECURITY.md`, `SYSTEM_ARCHITECTURE.md`, and `KNOWN_ISSUES.md`. Within that understood scope, the system meets its stated objectives, and the path to closing its remaining gaps is already laid out in `PROJECTFLOW_ROADMAP.md` and `FUTURE_SCOPE.md`.

**This SRS supersedes the technology descriptions in the existing generated proposal document** (`scripts/generate-proposal.js` / the downloadable `.docx`), which describes an earlier, pre-implementation Firebase/MySQL/React+Express/Bootstrap concept that was not what was ultimately built. That generator should be updated to reflect the architecture described in this document and throughout `docs/` before it is used for any formal submission.
