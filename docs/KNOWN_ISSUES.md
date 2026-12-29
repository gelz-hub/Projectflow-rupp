# ProjectFlow — Known Issues

> A consolidated, honest list of every known limitation in ProjectFlow as of this writing. Nothing here is hidden or downplayed — this document exists specifically so that limitations are disclosed clearly (appropriate for inclusion in a university FYP report) rather than discovered by surprise. Cross-referenced with `PROJECTFLOW_ROADMAP.md` (Technical Debt / Known Issues) and `SECURITY.md`, consolidated here into one place.

## Architectural

4. **`next-auth` is an installed, unused dependency.** It is not wired to anything — a real, custom JWT-cookie session (`src/lib/session.ts` + `src/proxy.ts`) was built instead; do not assume `next-auth` provides any protection.

~~1. No server-verified session existed.~~ **Fixed** in the `priority-1-auth-rbac-proposals` pass — `POST /api/auth/login` now sets a signed httpOnly JWT cookie (`jose`), `GET /api/auth/me` verifies it server-side, and `src/proxy.ts` rejects any mutating `/api/*` request without a valid session (401) and re-attaches server-verified `x-user-id`/`x-user-role` headers, discarding any client-supplied ones. The client's persisted user is reconciled against this real session on every app load (`src/app/page.tsx`).

~~2. No server-side authorization existed.~~ **Partially fixed** in the `priority-1-auth-rbac-proposals` pass — `src/lib/auth-server.ts::requireRole()` now enforces role checks on `POST /api/users`, `POST /api/contents`, `PATCH /api/submissions`, all `/api/proposals` mutations, and `PATCH /api/users/[id]`. **Not yet exhaustive**: older routes this pass didn't touch (e.g. `PUT /api/users/[id]/profile`, `PUT`/`DELETE /api/projects/[id]`, `PATCH /api/calendar`) still have no server-side role/ownership check — see `PROJECTFLOW_ROADMAP.md`'s Next Priorities for the planned full sweep.

~~3. Notifications were a single global, unscoped feed.~~ **Fixed** in the `finish-remaining-features` pass — `Notification.recipientId` is now read and written throughout: `recipientId: null` is a global broadcast, a real user id scopes a notification to that user, and bulk actions (mark-all-read, clear-all) are scoped strictly to the requesting user. Note this scoping still relies on a client-supplied `userId` query/body param rather than a verified session (see item 1) — a malicious client could still pass an arbitrary `userId`, but the *default, UI-driven* behavior no longer leaks or cross-affects other users' personal notifications.

## Data & Database

5. **Several routes perform full-table scans with in-JS filtering** rather than a database-level filtered query: `GET /api/analytics` and `GET /api/users/[id]` both call `db.project.findMany()` with no `where` clause; `GET /api/conversations` and `POST /api/conversations` both call `db.conversation.findMany()` with no filter. Fine at the current demo-data volume (dozens of rows); would need real filtering/pagination before production scale.
6. **No relational integrity is enforced by the database.** Every cross-model reference (`supervisorId`, `departmentId`, `contentId`, etc.) is a plain unconstrained string column, not a Prisma `@relation` or a database foreign key. Referential integrity is only as good as each individual API route's own existence checks — and not every route has one (see item 8).
7. **A cosmetic data-quality quirk**: a seeded `FACULTY`-role user (`fac-0`) shares the exact display name "Dr. Sarah Chen" with the unrelated `demo-supervisor` account. Different users, different emails/roles — only noticeable if compared side-by-side in the Admin Panel or Faculty directory. Left as-is because a meaningful amount of name-based matching logic elsewhere in the app depends on exact name strings, and renaming either account was judged riskier than the cosmetic issue itself.
8. **Not every mutating-by-id route existence-checks before acting.** `PUT`/`DELETE /api/calendar` and the single-id actions on `PATCH /api/notifications` will throw an unhandled Prisma error (surfacing as a generic 500) if given an id that doesn't exist, rather than a clean 404. Low practical risk since ids in the UI always come from a real fetched list.
9. **`POST /api/submissions` does not validate that `supervisorId` references a real user** (unlike `POST /api/projects`, which does validate `supervisorId`). If a caller supplies a bad or missing `supervisorId`, the submission is created but will never appear in any supervisor's Review Queue, with no error surfaced.
10. **Analytics' weekly/monthly trend charts blend real counts with an arbitrary synthetic baseline** ("so the chart isn't flat zero") — the exact numbers shown are not pure real data. Fine for a demo visualization; would need to be pure real data (or explicitly marked illustrative) before being used for an actual reporting decision.

~~11. `src/lib/db.ts` logged every SQL query unconditionally, including in production.~~ **Fixed** in the `comprehensive-quality-audit` pass — now gated to non-production only. See `worklog.md`.

## Feature Completeness

11. **A project has no discussion.** There is no `Comment`-on-`Project` schema or endpoint. Uploaded files, also those in the Files tab, are saved on the local disk (`src/lib/file-storage.ts`), which does not work on Vercel.
14. **No real password-reset flow exists.** `POST /api/auth/forgot-password` is a working endpoint but an honest placeholder — it always returns a generic success message without sending anything, since no email/SMTP backend exists. Self-service password *change* (for a user who knows their current password) is fully working via the Settings page and `PUT /api/users/[id]/profile`. A genuinely forgotten password can currently only be fixed by a direct database update.

~~12. No dedicated Settings page existed.~~ **Fixed** in the `finish-remaining-features` pass — a `settings` view now exists (`ViewId` union, all three `ROLE_VIEWS`, `src/components/views/settings.tsx`), reachable from the account dropdown for all three login-capable roles, covering appearance, notification preferences, a profile-editor link, and password change.

~~13. Admin content authoring and "Add user" had no working UI.~~ **Fixed** in the `finish-remaining-features` pass — the Admin Panel's Content tab now has a "Create content" dialog wired to `POST /api/contents`, and the Users tab's "Add user" button now opens a dialog wired to `POST /api/users`.
15. **"Upload Proposal" and "Reports" are not real, distinct features** (found while verifying workflow names during the `comprehensive-quality-audit` pass): the Dashboard's "Proposal" button only *downloads* a generated `.docx`, there is no UI for a student to *upload/submit* a proposal for review (`PROJECT_PROPOSAL` exists only as an unused `Submission.type` label); and there is no dedicated Administrator "Reports" page — the closest equivalents are the Admin Panel's stat cards and the shared Analytics dashboard.

## Non-Functional

16. **No automated test suite exists.** Zero unit or integration tests. All verification has been manual/agent-driven click-through testing (see `TESTING_GUIDE.md`), which is thorough but not repeatable/regression-proof the way automated tests would be.
17. **No rate limiting exists anywhere**, including on `GET /api/proposals/generate`, which spawns a synchronous child process per request — repeated rapid requests could pile up concurrent document-generation processes.
18. **No explicit CORS policy or CSRF protection is configured.** The session cookie is `sameSite: 'lax'`, which blocks it from being sent on cross-site POST/PUT/PATCH/DELETE requests (mitigating the most common CSRF vector), but there is no CSRF token and no explicit CORS allowlist. Since this pass introduced the first real cookie-based session, this item's risk profile changed from theoretical to worth a dedicated review — see `SECURITY.md`.
19. **Cross-browser verification has only used headless Chromium.** Firefox/Safari-specific rendering quirks (backdrop-filter support for the "liquid glass" UI effects, `oklch()` color function support in older browser versions) have not been independently verified.
20. **SQLite + local-disk file storage (`public/uploads/`, `download/`) requires persistent disk at the deployment target.** Not compatible with a purely ephemeral/serverless hosting platform (e.g. unmodified Vercel) without first migrating to a networked database and external object storage — see `DEPLOYMENT.md` §7.
21. **114 unused-import/variable warnings across 31 files**, only discovered in the `comprehensive-quality-audit` pass because `@typescript-eslint/no-unused-vars` had been silently set to `"off"` in `eslint.config.mjs`. Re-enabled as a non-blocking `"warn"` (verified `bun run lint` still exits 0), but the 114 individual findings themselves are not yet cleaned up — mechanical, no functional impact, deferred to avoid a risky mass-edit across 31 files this late in the project. Run `bun run lint` to see the current list.

## Explicitly Not Bugs (documented here to prevent re-investigation)

- `net::ERR_BLOCKED_BY_ORB` on Unsplash image requests and `net::ERR_CONNECTION_REFUSED` on the optional chat socket (port 3001) are sandboxed-test-environment artifacts, not application bugs — the app already degrades gracefully in both cases.
- The demo login screen's role-picker pre-fills real (seeded) plaintext demo credentials into the password field client-side — this is intentional one-click demo UX for the four known demo accounts, not a credential leak of real user data.
