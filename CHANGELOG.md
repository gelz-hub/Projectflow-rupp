# Changelog

All notable changes to ProjectFlow are recorded here, most recent first. This file is derived from `worklog.md` (the detailed chronological engineering log) — treat `worklog.md` as the authoritative narrative for *why* something changed, and this file as the scannable summary of *what* shipped.

**Process going forward** (see `docs/PROJECTFLOW_RULES.md` §15 and `docs/CONTRIBUTING.md`): whenever a feature or fix is completed, add an entry here under `[Unreleased]`, then move it into a dated release section when a version is cut. Update this file in the same change as the corresponding `worklog.md` entry — never let them drift apart.

## [Unreleased]

### Added: reset a forgotten password with Telegram (2026-12-29)
- "Forgot password" on the sign-in page sends a code to the person's own Telegram, if they connected it. With the code they choose a new password. Everybody else asks the admin, who sets one under Users, Edit.
- The page never tells whether an account exists or has Telegram. A code is 8 random digits, works once within 10 minutes and allows 5 tries. A person gets at most 5 codes an hour, a minute apart. Only a hash of it is stored. Removed people get no code.
- A reset, or a new password from the admin, ends all earlier sign-ins of that person. Changing your own password in Settings does not.
- Connecting Telegram in Settings now asks for the password, because reset codes go there. People who are already connected stay connected.
- Needs the migration `20261229110000_password_reset`.

### Added: edit, remove and restore users (2026-12-29)
- An admin can edit a person's name, email, role, faculty, year or job title, and set a new password (Users, Edit). A new name also shows on their projects, proposals, reports, meetings and messages.
- An admin can remove a person. They can no longer sign in, an open session ends, and they disappear from lists, search and people pickers. Their row and their past work stay, and the admin can restore them (Users, Removed).
- A supervisor who still has students, unfinished projects or open proposals can only be removed when another supervisor takes over all of it. Finished projects keep their supervisor. Restoring somebody does not give the work back.
- Admins cannot remove themselves or change their own role, so there is always an admin. A role cannot change once the person has work that belongs to it.
- The role now comes from the database on every request, not from the session cookie, so a changed role works at once.
- Needs the migration `20261229100000_removed_users`.

### Added: private online storage for uploaded files (2026-12-29)
- With `BLOB_READ_WRITE_TOKEN` set, uploads go to a private Vercel Blob store. The browser sends the file there itself, so files up to 50 MB work on Vercel, where a request to the app can be 4.5 MB at most.
- Without the token, files are kept in `storage/` on the computer. They are no longer put in `public/uploads/`, where anybody with the address could open them.
- Files open through `/api/files/...`, which first checks that the signed-in person may see the proposal, report, project or chat the file is attached to. Everybody who is signed in can see profile photos. Visitors see initials.
- Fixed: files over 10 MB could not be uploaded, although the limit is 50 MB.
- Fixed: lists of messages showed the stored data of a file or a voice message. They now show its name.

### Added: suggested teammates, project deadlines and project files (2026-12-29)
- A student can suggest teammates in a proposal. The supervisor sees them and finds them already picked when choosing "Team", but still decides who works on the project.
- A project has a Deadlines tab. Its supervisor adds, moves, removes and ticks off deadlines, and students are told about new and moved ones. They also appear in the overview, the dashboard, the calendar and the reminders.
- A project has a Files tab. Its students and supervisor add links or files there. It also shows the files sent with the proposal and the reports; a student never sees a teammate's report files.
- Needs the migration `20261229060000_teammates_deadlines_files`.

### Added: Telegram notifications (2026-12-29)
- A person can connect their own Telegram in Settings and gets their ProjectFlow notifications there. They can disconnect in Settings or send /stop to the bot. Nobody else is messaged.
- A daily job makes and sends deadline reminders, so people who never open ProjectFlow get them too.
- A supervisor is told once when a proposal has waited 5 days, in the app and in Telegram.
- Notifications no longer contain the reason a supervisor gives for saying no to a meeting. It is shown in Meetings.

### Added: student reminders and meeting requests (2026-12-29)
- A student can remind their supervisor about a waiting proposal, every 3 days. Reminders appear in the proposal history.
- A student asks their supervisor for a meeting. The supervisor accepts, suggests another time or says no, and it becomes a meeting only when both agree.
- Students can plan a meeting directly only with other students.

### Added: solo or team projects, and supervisor scoring (2026-12-29)
- To approve a proposal, the supervisor chooses solo or team, the students, and one shared score or a score for each student. Approval creates the project, so students can no longer create one themselves.
- The project page has a Score tab. The project's supervisor saves a draft or publishes. Each student sees only their own published score, and admins can read published scores.
- Each supervisor sets the score parts and their points for their own project, because RUPP has no official ones. A project starts with report 30, working product 40, presentation 20 and teamwork 10. Changing the parts never alters a published score until the supervisor publishes a new one.
- Project members are now a real table (`ProjectMember`), filled from the existing names by the migration. My Projects and profiles use it.
- Supervisors can only edit the projects they supervise. The team moved from the project form to the project page.

### Changed: supervisor-only proposal approval (2026-12-29)
- The supervisor's decision on a proposal is final. The admin approval stage and its `ADMIN_APPROVE`/`ADMIN_REJECT` actions are gone, and the student is notified as soon as the supervisor decides.
- Admins see proposals waiting for supervisors and can send a reminder, at most once a day per proposal.
- Proposals show how many days they have waited, longest first for supervisors and admins.
- Proposals that were waiting for an admin count as approved, because the supervisor had already approved them. No stored data is rewritten.

### Role scope decision — Coordinator role removed
- ProjectFlow supports exactly **three** login-capable roles: Student, Supervisor, Admin. A fourth role, Coordinator, was added in an earlier `[Unreleased]` pass and then removed as a deliberate project scope decision before ever shipping in a dated release. Its two responsibilities were folded into Admin, not dropped: **assign supervisors** and **final-stage proposal review** (the workflow's last stage was renamed `COORDINATOR_REVIEW` → `ADMIN_REVIEW`) are now Admin Panel tabs. The entries below have been edited in place to reflect the final state, since Coordinator never appeared in a released version — see `worklog.md`'s `remove-coordinator-role` entry for the full removal record (files touched, live-DB cleanup, verification).

### Added (User/Admin portal split)
- Two distinct portal shells within the existing SPA — `UserPortalShell` (Student/Supervisor: primary nav curated per role + a "More" section preserving every previously-accessible view; existing footer kept) and `AdminPortalShell` (Admin: flat management-console nav, distinct branding, no marketing footer). Selected automatically by `page.tsx` based on `user.role` — `navigate()`, auth, RBAC, and every API route are unchanged.
- `src/components/portals/shared/` — extracted, reused-by-both chrome (theme toggle, notification bell, portal logo, sidebar account footer), eliminating what would otherwise have been duplicated across two sidebars.
- A new Admin Portal "Audit Logs" nav item/page — an honest placeholder (no schema/endpoint exists), consistent with the existing Discussion/Files-tab convention.
- `AdminView` now supports deep-linking into a specific tab via a `tab` navigation param (used by the Admin Portal's Users/Supervisors/Departments nav items), implemented as a controlled `Tabs` component so repeated clicks between tabs on the same view actually switch tabs.

### Removed (production cleanup pass)
- 21 unused shadcn/ui component files, a fully dead toast-notification stack (nothing ever called it — the app uses `sonner` exclusively), and 1 unused hook.
- 29 now-unused npm dependencies (`react-hook-form`, `zod`, `next-auth`, `next-intl`, `uuid`, and others — see `worklog.md` for the full list).
- All 114 previously-deferred unused-import/variable ESLint warnings — `bun run lint` is now fully clean (0 warnings).
- ~1.9MB of root-level clutter: `tool-results/`, `docs.zip`, `examples/websocket/`, stray `dev.log`/`tsconfig.tsbuildinfo`, an old assignment-brief/scaffold archive, orphaned test-upload files, and a stale generated `.docx`.
- 2 debug `console.log()` calls in `src/lib/socket.ts`.

### Fixed
- **`GET /api/proposals/generate` (the proposal `.docx` template download)** was silently broken on any machine other than the project's original scaffold environment — `scripts/generate-proposal.js` had a hardcoded absolute Linux path (`/home/z/my-project/download/...`). Fixed to write relative to `process.cwd()`, matching what the API route already expects.

### Added
- `scripts/seed-production.ts` (`bun run db:seed:production`) — a minimal production seed: 8 real departments + one real Administrator account (random one-time password), no demo content. `scripts/seed.ts` is now explicitly the local-dev/demo-only seed (`bun run db:seed`).
- **Real session-based authentication**: signed httpOnly JWT cookies (`jose`), `POST /api/auth/logout`, `POST /api/auth/forgot-password` (placeholder — no email backend), "Remember me" on login, and `src/proxy.ts` enforcing that every mutating API request carries a valid session (401 otherwise). Client-side identity is now reconciled against the real session on every app load.
- **Multi-stage Proposal workflow**: new `Proposal`/`ProposalReview` models, `DRAFT → SUPERVISOR_REVIEW → ADMIN_REVIEW → APPROVED|REJECTED`, full audit timeline, file attachment (reuses `POST /api/upload`), student draft/edit/submit UI and supervisor/admin approve/reject UI (`src/components/views/proposals.tsx`, `proposal-detail.tsx`). Final-stage review is an Admin Panel tab.
- Server-side RBAC (`src/lib/auth-server.ts`) applied to `POST /api/users`, `POST /api/contents`, `PATCH /api/submissions`, all `/api/proposals` mutations, and the new `PATCH /api/users/[id]` (supervisor assignment).
- Project CRUD: `Project.archived` field + archive/unarchive action, server-side search (`q`) and pagination params on `GET /api/projects`, duplicate-title prevention (409) on create/rename.
- Firebase SDK scaffolding (`firebase`, `firebase-admin` installed; `src/lib/firebase.ts` client init, `src/lib/firebase-admin.ts` server init; env var placeholders documented in `docs/ENVIRONMENT_SETUP.md`) — not yet wired to any feature; Prisma/SQLite and the custom auth flow are unchanged.
- Admin "Add user" dialog (`src/components/views/admin.tsx`) wired to `POST /api/users` — creates students, faculty, supervisors, or admins with optional department, title, and password.
- Admin "Create content" dialog wired to the existing `POST /api/contents` — publish news/announcements/events/etc. directly from the Admin panel's Content tab.
- A new self-service **Settings** page (`src/components/views/settings.tsx`), accessible to all three login-capable roles via the account dropdown menu: appearance (theme), notification preferences (reuses the existing preferences sheet), a link out to the user's own profile, and a password-change form.
- `PUT /api/users/[id]/profile` now accepts `currentPassword`/`newPassword` to support the Settings page's password change.

### Fixed
- **Notification scoping**: `Notification.recipientId` was declared in the schema but never used — every user saw every notification, including other users' personal ones. `GET`/`PATCH /api/notifications` now scope correctly by `recipientId` (global broadcasts have `recipientId: null`; personal notifications are scoped to the owning user), and all bulk actions (mark-all-read, clear-all) are scoped strictly to the requesting user.
- **Security**: `PUT /api/users/[id]/profile` was returning the updated user row including the password hash (no `omit`) — fixed.

## [0.2.0] — Pre-Defense Hardening

The current state of the project (`package.json` version `0.2.0`), covering four consolidated audit passes plus the permanent documentation set.

### Added
- `docs/` — a full permanent documentation set (context, rules, roadmap, design system, architecture, database guide, API guide, permissions, feature matrix, UI checklist, testing guide, security, deployment, environment setup, decisions, known issues, future scope, demo script, contributing guide) synchronized with the actual implementation.
- `DELETE /api/projects/[id]` — projects can now be fully deleted (previously the "Delete project" menu item was a non-functional stub).
- `src/lib/password.ts` — scrypt-based password hashing utility.
- `src/lib/utils.ts::parseJson` — consolidated JSON-safe-parse helper (previously duplicated verbatim across 11 view files).
- `AvatarStack` consolidated into `src/components/ui-shared.tsx` (previously duplicated across 2 files, one copy entirely dead code).

### Fixed
- **Critical**: plaintext password storage and comparison replaced with scrypt hashing; the 3 existing demo accounts migrated in place.
- **Critical**: `password` field was being leaked in `GET /api/users`, `GET /api/users/[id]`, and `GET /api/departments/[id]` responses — fixed with Prisma `omit`.
- **Critical**: the "student submits a weekly report → supervisor reviews it" flow was silently broken — the frontend hardcoded `supervisorId: null` on submission creation, and the seed data never populated any project's real `supervisorId` or ever added the demo student to a project's team. Fixed at both layers, plus the live database's seeded rows were corrected in place.
- Fake "Discussion" and "Files" mock data on the Project Detail page replaced with honest "coming in a future update" empty states.
- `window.location.reload()` full-page-reload anti-pattern in the Calendar view replaced with proper state refetching.
- A dashboard/messages bug showing "Good afternoon, Dr." instead of the user's first name (an honorific-stripping bug in name parsing).
- Two dead buttons with no `onClick` handler at all (Messages, Student Profile) — removed or wired to real actions.
- Missing `aria-label` on several icon-only buttons across the app (a recurring defect class across every audit pass), including the mobile sidebar hamburger toggle.
- Missing input validation on `POST /api/comments` and `POST /api/contents` — both now return proper `400`/`404`/`409` errors instead of risking an unhandled `500`.
- `typescript: { ignoreBuildErrors: true }` removed from `next.config.ts` — production builds now fail loudly on real type errors, as they should; the unrelated `examples/`/`mini-services/` scratch directories that this had been masking a build failure from are now correctly excluded in `tsconfig.json` instead.
- An out-of-bounds array-indexing bug in `scripts/seed.ts` that silently gave several seeded projects fewer than 3 (sometimes zero) team members.

### Verified (no code change, confirmed working)
- Zero horizontal-overflow bugs across 135 automated checks spanning 4 breakpoints (Mobile/Tablet/Laptop/Desktop) × 3 roles.
- Full click-through of every page/button/modal/form for all three roles with zero real console errors.
- `bunx tsc --noEmit`, `bun run lint`, and `bunx next build` all clean.

### Documented, not fixed (tracked as ongoing known issues — see `docs/KNOWN_ISSUES.md`)
- No server-verified session exists anywhere in the app; all authorization is client-side only.
- The notification feed is global/unscoped across all users (no per-recipient targeting).
- Several full-table-scan query patterns (`analytics`, `users/[id]`, `conversations`) acceptable at current demo-data scale.

## Earlier History (feature build-out)

The following milestones, drawn from earlier `worklog.md` entries, established the bulk of ProjectFlow's functionality prior to the pre-defense hardening pass above. Grouped by theme rather than exact chronological task IDs, since the original entries predate this changelog's existence:

### Core platform build-out
- Initial Next.js + Prisma + SQLite project scaffold, database schema (15 models), and demo seed data for a single-university (RUPP) dataset.
- Dashboard with role-aware widgets (weather, quote of the day, activity feed, upcoming events, deadline countdown).
- Projects module: grid and Kanban views, project detail page with timeline/overview/files/discussion tabs.
- Meetings, Calendar, Notifications, Analytics, Messages, Admin Panel, Department/Student directories, News, and Gallery views.
- Follow/social graph, comments on news content.

### Feature completion pass ("items 3 through 8" and related entries)
- Review Queue (Supervisor) built out with a real `Submission` model and full approve/reject workflow.
- My Students / My Projects filtering wired to real `supervisorId` and team-membership relationships.
- Frontend "save" buttons (meeting notes, schedule meeting dialog, project Kanban drag) connected to real, previously-unwired API calls.
- Hardcoded-identity bugs fixed (a hardcoded `CURRENT_USER` constant on news comments, hardcoded badges/certificates/publications on student profiles replaced with honest per-user data or empty states).
- Analytics rewritten from randomized placeholder numbers to real aggregated activity/submission data.
- File upload endpoint (`POST /api/upload`) and on-demand proposal `.docx` generation (`GET /api/proposals/generate`) added.

### Responsive & navigation polish
- Responsive/navigation/typography pass across marketing and in-app views.

---

_Versions prior to `0.2.0` were not independently tagged; `package.json` has carried version `0.2.0` throughout the audit passes documented above. Future releases should bump this version and add a new dated section here._
