# ProjectFlow — Permissions

> Documents what each role can actually do, as enforced by the real code. **Updated caveat** (previously: *no* server-side enforcement existed anywhere): permissions below are enforced **on the client** via `canAccess(role, view)`/`ROLE_VIEWS` (`src/lib/store.ts`, controls which views/nav items render) **and, for a specific set of routes, on the server** via `src/lib/auth-server.ts::requireRole()`, reading an identity that `src/proxy.ts` verified from a signed session cookie. **Server-side coverage is not yet exhaustive** — routes explicitly listed under "server-enforced" below reject the wrong role with 403 (or an unauthenticated caller with 401); every other route is still reachable by any authenticated user regardless of role, exactly as before. This is a real, narrowed-but-not-closed gap, not an oversight in this document — see `SECURITY.md` §2 and `PROJECTFLOW_ROADMAP.md`.

Four role values exist at the database level (`STUDENT | FACULTY | SUPERVISOR | ADMIN`), but only three can log in — `FACULTY` is rejected at login (403) and exists purely as directory/reference data (department faculty listings, project supervisor targets). This document covers the three that can actually authenticate.

> **Note on scope**: ProjectFlow previously had a fourth login-capable role, Coordinator, with its own portal for assigning supervisors and performing the final-stage proposal review. That role was **removed as a deliberate project scope decision** — the FYP supports exactly three roles (Student, Supervisor, Admin). Coordinator's two responsibilities were folded into Admin rather than dropped: supervisor assignment (`PATCH /api/users/[id]`) is an Admin-only action. Final-stage proposal review was also Admin-only until 2026-12-29, when it was removed: the supervisor's decision on a proposal is now final. See `worklog.md`'s `remove-coordinator-role` entry for the full removal record.

---

## Student

### Accessible modules (views)
Dashboard, News & Updates (+ detail), Gallery, Faculties (Departments, + detail), Students (+ profile), Projects (+ detail), Analytics, Calendar, Meetings (+ detail), Notifications, **My Projects**, Messages, Settings, **Proposals** (+ detail).

### Allowed actions
- Log in / log out — backed by a real signed session cookie (see `SECURITY.md` §1, §4), with an optional "remember me" (30-day session vs. 1-day default).
- View the personalized Dashboard (weather, quote, activity feed, upcoming events, project progress).
- Browse and read News, Gallery, Department directory, Student/Faculty directory.
- View any project's detail page. Students cannot create or edit projects (server-enforced): their project is created when the supervisor approves their proposal.
- On their own projects (server-enforced): read the deadlines, add files and remove the files they added.
- See their own published score on their project's Score tab, never a draft or a teammate's score (server-enforced).
- View Analytics (global, not filtered to "my own" data — the Analytics endpoint returns platform-wide aggregates for every role).
- View and interact with the Calendar (create/edit/delete PERSONAL events; view GLOBAL and, if applicable, FACULTY events).
- View and schedule Meetings; view meeting detail, save notes, toggle action items.
- View and manage Notifications (mark read, archive, clear) — scoped to their own personal notifications plus global broadcasts; bulk actions scoped strictly to their own `recipientId`-scoped rows.
- Manage their own **Settings**: appearance/theme, notification preferences, password change, and a link out to the profile editor.
- **My Projects**: view projects where they're a team member; **Submit weekly report** (creates a `Submission` targeted at that project's real supervisor).
- **Proposals** (server-enforced): create a `DRAFT` proposal (`POST /api/proposals`, STUDENT-only, 403 for any other role); edit/upload-a-file/delete their own draft (`PUT`/`DELETE /api/proposals/[id]`, 403 if not the proposal's owner or if it's no longer a DRAFT); **Submit** it for review (`PATCH … action: SUBMIT`, must be the owner); view its stage and full review timeline at any point.
- Follow/unfollow other users; view follower/following counts on any profile.
- Post comments (and replies) on news articles.
- Send/receive direct messages, including voice notes and file attachments.
- Edit their **own** profile via the Edit Profile dialog on their own profile view.

### Restricted actions
- **Server-enforced**: cannot create another user (`POST /api/users` requires ADMIN), cannot create content (`POST /api/contents` requires ADMIN), cannot approve/reject a submission (`PATCH /api/submissions` requires SUPERVISOR/ADMIN), cannot act on a proposal at the supervisor or admin-review stage (`PATCH /api/proposals/[id]` checks both role and stage), cannot assign another student's supervisor (`PATCH /api/users/[id]` requires ADMIN).
- **UI-only (not server-enforced)**: cannot see **Review Queue**, **My Students**, or the **Admin Panel** in the sidebar — but nothing server-side stops a direct call to routes those views use that aren't in the "server-enforced" list above (e.g. `PUT`/`DELETE /api/projects/[id]`, `PUT /api/users/[id]/profile` for another user's profile).

---

## Supervisor

### Accessible modules (views)
Dashboard, News & Updates (+ detail), Gallery, Faculties, Students (+ profile), Projects (+ detail), Analytics, Calendar, Meetings (+ detail), Notifications, **Review Queue**, **My Students**, Messages, Settings, **Proposals** (+ detail).

(Identical to the Student set, except **Review Queue** + **My Students** replace **My Projects**.)

### Allowed actions
- Everything listed under Student's "Allowed actions" above **except** "My Projects"/"Submit weekly report" and proposal *creation* (a supervisor cannot `POST /api/proposals` — server-enforced STUDENT-only).
- **Review Queue** (server-enforced role, not yet server-enforced ownership): `PATCH /api/submissions` requires SUPERVISOR/ADMIN, but does not yet check that the specific submission's `supervisorId` matches the caller — the UI only shows a supervisor their own queue, but a different supervisor's client could still act on someone else's submission via a direct call.
- **My Students**: view the roster of students whose `User.supervisorId` points to them; view each student's linked projects; send messages/schedule reviews from that roster.
- **Proposals**: view/act on any proposal at the `SUPERVISOR_REVIEW` stage where they are the assigned supervisor (server-enforced — `SUPERVISOR_APPROVE`/`SUPERVISOR_REJECT` require the caller's verified id to match `Proposal.supervisorId`). The decision is final; no admin step follows.
- Create a project, and edit or archive the projects they supervise (server-enforced).
- **Deadlines and files** (server-enforced, only for projects they supervise): add, change, remove and tick off deadlines; add files and remove any file. Admins can read both.
- **Team and scoring** (server-enforced, only for projects they supervise): choose solo or team, the students, and one shared score or a score for each student; save a draft score, publish it, and publish changes. No other role can do this.

### Restricted actions
- **Server-enforced**: can remind the supervisor only about their own waiting proposal, every 3 days; can ask only their own supervisor for a meeting, and cannot accept their own request; cannot create a user or content (403); cannot assign a student's supervisor (403).
- **UI-only**: cannot see **My Projects** or the **Admin Panel** in the sidebar. The Calendar's "Global" event toggle is gated to `isAdmin` client-side — the API itself still accepts `visibility: 'GLOBAL'` from any authenticated caller.

---

## Administrator

### Accessible modules (views)
Dashboard, News & Updates (+ detail), Gallery, Faculties, Students (+ profile), Projects (+ detail), Analytics, Calendar, Meetings (+ detail), Notifications, Messages, Settings, **Proposals** (+ detail), **Admin Panel**.

### Allowed actions
- Everything available to every other role, except deciding on proposals, which only the assigned supervisor can do. Every server-enforced check in this document that lists multiple allowed roles includes ADMIN.
- **Admin Panel** (`AdminView`): view platform-wide stats; view the full Registered Users list across all roles; tabs for Users / Supervisors / Proposals / Faculties / Content / System.
  - **Users tab**: the "Add user" dialog (`POST /api/users`), "Edit" (`PATCH /api/users/[id]`), "Remove user" (`DELETE /api/users/[id]`) and "Restore" (`POST /api/users/[id]/restore`), all server-enforced ADMIN-only. Admins cannot remove themselves or change their own role.
  - **Supervisors tab** (formerly the Coordinator role's "Assign Supervisors"): assign or unassign a student's supervisor (`PATCH /api/users/[id]`, server-enforced ADMIN-only, validates the target is a real SUPERVISOR/ADMIN).
  - **Proposals tab** (formerly the Coordinator role's final-stage review): view proposals waiting for a supervisor and send that supervisor a reminder (`POST /api/proposals/[id]/remind`, once per 24 hours for admins). Admins cannot approve or reject a proposal, choose a team, or give a score. They can read a score after it is published.
  - **Content tab**: the "Create content" dialog (`POST /api/contents`, server-enforced ADMIN-only).
- Create GLOBAL-visibility calendar events via the Calendar UI's admin-only "Global" toggle (client-side gate only — the API itself still accepts `visibility: 'GLOBAL'` from any authenticated caller).

### Restricted actions
- None that are role-specific — Admin is the only role with no server-enforced 403 anywhere in this document.
- **UI-only**: the Admin nav doesn't surface **My Projects** or **Review Queue** as dedicated items, but nothing (server- or client-side) stops an Admin from reaching the underlying endpoints those views use.
- Cannot create or edit a `Department` — no such endpoint exists anywhere in the app (see `KNOWN_ISSUES.md`); the Admin Panel's "Faculties" tab is read-only.

---

## Cross-Cutting Notes

- **Server-side enforcement now exists, but is not exhaustive.** The routes explicitly named above (users, contents, submissions, proposals, supervisor assignment) reject the wrong role with 403 and an unauthenticated caller with 401. Every other mutating route (`PUT`/`DELETE /api/projects/[id]`, `PUT /api/users/[id]/profile`, `PUT`/`DELETE /api/calendar`, `PATCH /api/notifications`, etc.) only requires *some* valid session — it does not yet check that the session's role or identity should be allowed to perform that specific action. See `SECURITY.md` §2 for the exact list and `PROJECTFLOW_ROADMAP.md`'s Next Priorities for the planned full sweep.
- **No permission is scoped to "my own data" at the database level for GET requests.** A student's "My Projects" filter, a supervisor's "My Students"/"Review Queue" filter, and an admin's full user list are all just different query parameters against the same unrestricted `GET` endpoints — any authenticated client can request any other filter's data by changing the query string.
- **Editing another user's profile is not blocked** — `PUT /api/users/[id]/profile` requires a valid session but no ownership check. The only reason a student can't casually edit a supervisor's bio today is that the UI's Edit Profile dialog only appears on `currentUser.id === u.id`'s own profile — a direct API call from an authenticated session would not be stopped.
- **The `FACULTY` role cannot log in at all** (rejected with 403 at `/api/auth/login`) and therefore has no permissions to document beyond "appears as directory data and as a resolvable `supervisorId` target for projects."

For the module-by-module accessibility grid, see `FEATURE_MATRIX.md`.
