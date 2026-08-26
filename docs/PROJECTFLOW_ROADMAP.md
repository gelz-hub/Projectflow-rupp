# ProjectFlow — Roadmap

> Status snapshot as of the `remove-coordinator-role` entry in `worklog.md`. This document should be updated whenever a module's status changes — it is a living record, not a one-time report.

## Role scope

ProjectFlow supports exactly **three** login-capable roles: Student, Supervisor, Admin. A fourth role, Coordinator, existed for one development pass (with its own portal for supervisor assignment and final-stage proposal review) and was then **removed as a deliberate project scope decision** — see the `remove-coordinator-role` entry in `worklog.md`. Its two responsibilities were folded into Admin, not dropped: supervisor assignment and final-stage proposal review are now Admin Panel tabs.

## Current Completion Percentage

**~97%** overall. Every major feature area is implemented against the real database and API (not mocked): real session-based authentication, dashboard, projects, meetings, calendar, review queue, my students, notifications (per-recipient scoped), analytics, messaging, admin panel (including former Coordinator responsibilities), the proposal submission/approval workflow, settings, department/student directories, news, and gallery. The remaining ~3% is the honestly-labeled "coming soon" project sub-features (Discussion/Files tabs), a real password-reset email flow, and an automated test suite.

## Current Milestone

**Coordinator role removal** — complete. Following the prior Priority 1 pass (real auth/RBAC + proposal workflow, which had introduced a 4th Coordinator role), this milestone reversed that role addition as an explicit project scope decision: ProjectFlow supports exactly three roles. The role's two responsibilities (assign supervisors, final-stage proposal review) were moved into the Admin role rather than dropped. Exit criteria (clean `tsc`, clean `lint`, successful `next build`, zero remaining `COORDINATOR`/`coordinatorId` references in code, a verified end-to-end proposal lifecycle with Admin performing the final review, and no regressions to Student/Supervisor behavior) are all met.

## Completed Modules

| Module | Status | Notes |
|---|---|---|
| Authentication | ✅ Working | Real session: signed httpOnly JWT cookie, scrypt password hashing, "remember me", server-verified on every load via `src/proxy.ts` |
| RBAC | ✅ Working | Client-side (`canAccess()`/`ROLE_VIEWS`, unchanged) **and** server-side (`src/lib/auth-server.ts::requireRole()`, applied to the routes touched by this pass — not yet exhaustive across every route, see Known Issues) |
| Dashboard | ✅ Working | Role-aware widgets, weather, quote of the day, activity feed, proposal template download |
| Proposal workflow | ✅ Working | Draft → edit → file upload → submit → supervisor review → admin review → approved/rejected, full audit timeline. Final-stage review + supervisor assignment are Admin Panel tabs (formerly a dedicated Coordinator role, removed — see Role scope above) |
| Projects (CRUD) | ✅ Working | Create/edit/delete/archive, server-side search + pagination params, duplicate-title prevention; grid + Kanban views |
| Meetings | ✅ Working | Schedule, view detail, save notes, toggle action items |
| Calendar | ✅ Working | Personal/faculty/global events, month/week/day/agenda views, full CRUD |
| Review Queue (Supervisor) | ✅ Working | Approve/request-changes, role-gated server-side, verified end-to-end with the student submission flow |
| My Students (Supervisor) | ✅ Working | Roster filtered by `User.supervisorId` |
| My Projects (Student) | ✅ Working | Team-membership-filtered project list, "Submit weekly report" correctly linked to the real supervisor |
| Notifications | ✅ Working | Fully functional UI (read/archive/clear), scoped per-recipient (`recipientId`: `null` = global broadcast, a user id = personal); bulk actions scoped strictly to the requesting user |
| Analytics | ✅ Working | Real aggregated metrics blended with a baseline padding formula for visual fullness (see Known Issues) |
| Messaging | ✅ Working | Text, voice notes, file attachments; optional real-time layer via a separate socket.io service |
| Admin Panel | ✅ Working | User/supervisors/proposals/faculty/content/system tabs; "Add user" and "Create content" dialogs role-gated server-side. Supervisors and Proposals tabs are the former Coordinator role's responsibilities, now Admin-only |
| Settings (self-service) | ✅ Working | Appearance, notification preferences, password change, and a link to the profile editor — accessible to all three login-capable roles |
| Department & Student directories | ✅ Working | Real data, real search/filtering |
| News & Gallery | ✅ Working | Content browsing, comments (now validated), lightbox gallery |
| Follow / social graph | ✅ Working | Follow/unfollow, follower/following counts on profiles |
| Proposal (.docx) template generation | ✅ Working | On-demand server-side document generation and download — a template downloader, distinct from the proposal *submission* workflow above |
| Responsive layout | ✅ Working | Verified with 135 automated overflow checks + targeted visual review across 4 breakpoints × 3 roles, zero bugs found (Proposal/Admin Panel views built to the same standard, not yet re-audited at that scale) |

## Modules In Progress / Partially Implemented

| Module | Status | What's missing |
|---|---|---|
| Project Detail → Discussion tab | 🟡 Honest placeholder | No `Comment`-on-`Project` schema/endpoint exists; shows an empty state rather than fake data by design |
| Project Detail → Files tab | 🟡 Honest placeholder | No per-project file-storage schema/endpoint exists; same honest-empty-state treatment |
| Server-side RBAC coverage | 🟡 Partial | Applied to every route this pass's features touched (users, contents, submissions, proposals, supervisor assignment); older routes like `PUT /api/users/[id]/profile` still have no ownership/role check — pre-existing, not yet swept |

## Remaining Modules (Not Started)

- A real password-reset email flow — `POST /api/auth/forgot-password` is a working placeholder (returns a generic message) with no email/SMTP backend behind it.
- Department CRUD (create/edit/delete a `Department`) — no such endpoint exists; the Admin Panel's Faculties tab is currently read-only + a link into Projects.
- Admin-driven content moderation workflows (approve/reject news submissions, etc.) — content creation has a real admin UI, but there is no review/moderation queue for it.
- Automated test suite (unit or integration) — currently zero test coverage; all verification has been manual/agent-driven QA.

## Technical Debt & Known Issues

The full itemized list is maintained in **[`KNOWN_ISSUES.md`](./KNOWN_ISSUES.md)**. The standout item, repeated here because it drives the roadmap priorities below:

1. **Server-side RBAC is not yet applied to every route** — this pass covered the routes its own features touch (users, contents, submissions, proposals, supervisor assignment); a full sweep of every remaining mutating route (e.g. `PUT /api/users/[id]/profile` has no ownership check) has not been done.

## Future Enhancements

See **[`FUTURE_SCOPE.md`](./FUTURE_SCOPE.md)** for the full near/mid/long-horizon list. This roadmap's "Next Priorities" section below covers only the immediate next steps.

## Release Checklist

A quick top-level gate before treating a change as "release-ready" — for the comprehensive per-module checklist, see [`UI_CHECKLIST.md`](./UI_CHECKLIST.md) and [`TESTING_GUIDE.md`](./TESTING_GUIDE.md). Verify all of the following (all currently pass as of this writing):

- [ ] `bunx tsc --noEmit` is clean.
- [ ] `bun run lint` is clean.
- [ ] `bunx next build` succeeds with full type-checking (no `ignoreBuildErrors` escape hatch).
- [ ] The student → supervisor submission loop works end-to-end against the live database.
- [ ] The proposal workflow (draft → submit → supervisor approve → admin approve) works end-to-end against the live database.
- [ ] No console errors on a full click-through of every nav item for all three roles.
- [ ] No horizontal overflow at Mobile/Tablet/Laptop/Desktop widths.
- [ ] `worklog.md` has a new entry describing what changed.
- [ ] Any `docs/` file whose facts changed has been updated in the same pass.

## Next Priorities

In order of impact if more development time becomes available:

1. Sweep every remaining mutating API route for server-side role/ownership checks (currently only the routes this pass's features touch are covered).
2. Introduce a minimal automated test suite (starting with the API validation logic, which is the most regression-prone layer given how much of it was added reactively).
3. Build a real password-reset email flow behind the existing placeholder endpoint.
4. Build an admin content-moderation workflow (approve/reject/flag) now that content creation has a real UI.
5. Department CRUD, if the Admin Panel's Faculties tab needs to become more than read-only.
