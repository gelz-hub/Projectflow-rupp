# ProjectFlow — Future Scope

> Realistic future improvements for ProjectFlow, distinguished from `PROJECTFLOW_ROADMAP.md`'s near-term "Next Priorities" by being longer-horizon and more exploratory. Everything here is grounded in the current implementation (extending or replacing something that actually exists) rather than speculative feature invention unrelated to the app's real direction.

## Near-Horizon (natural next steps on the existing foundation)

1. **Real server-verified sessions.** The single highest-leverage change available (see `SECURITY.md`, `PROJECTFLOW_ROADMAP.md`). Once identity can be verified server-side, several other items below become safe to build that currently aren't:
   - Per-recipient notification scoping (the `Notification.recipientId` column already exists, unused — this becomes straightforward once there's a verified caller to key it on).
   - Real server-side role enforcement on sensitive routes (submission approval, project deletion, admin actions).
   - Per-user rate limiting.
2. **Project-level Discussion and Files**, replacing the current honest "coming in a future update" placeholders. Would need: a `Comment`-shaped relation to `Project` (the existing `Comment` model is currently scoped to `Content`/news articles only) and a real per-project file-storage mechanism (reusing the existing `POST /api/upload` pattern, scoped to a project).
3. **An admin content-authoring UI** wired to the already-validated `POST /api/contents` endpoint — today that endpoint exists and works but no view calls it, so news/announcements are seed-data-only.
4. **A dedicated Settings page** (notification preferences beyond the existing local-only preferences sheet, account/security settings, theme preferences consolidated in one place) — there is currently no `settings` entry in the app's view system at all.
5. **Pagination** for the list-heavy endpoints (`users`, `projects`, `contents`) rather than a flat `limit`/`take` cap — needed before the Admin user list or Projects grid would remain usable at real institutional scale (hundreds+ of users/projects).
6. **A minimal automated test suite**, starting with the API validation logic (the most regression-prone layer, since so much of it was added reactively during past audit passes) and expanding to critical end-to-end flows (the student → supervisor submission loop, in particular, given its history as this project's single most impactful bug).

## Mid-Horizon (meaningful new capability, still grounded in the existing domain)

7. **Real-time notifications**, extending the existing optional `socket.io` chat layer (currently used only for live message delivery) to also push live project-status/review updates — the infrastructure pattern (a separate mini-service the main app degrades gracefully without) already exists and could be reused.
8. **Password reset flow** (currently entirely absent) — likely an email-based token flow, which would also be the natural point to introduce a real transactional email integration (not currently present anywhere in the stack).
9. **A password-reset-adjacent "admin can reset a user's password" flow** for the Admin Panel, useful in a real institutional deployment where students/faculty will forget passwords.
10. **File storage migration** to a real object-storage service (S3, Firebase Storage, or similar) — both to solve the ephemeral-filesystem deployment blocker (see `DEPLOYMENT.md` §7) and to add capabilities local disk can't easily provide (CDN delivery, image resizing/optimization, virus scanning).
11. **Database migration to a networked engine** (Postgres/MySQL) — the natural pairing with the file-storage migration above, unlocking real serverless/Vercel-style deployment and removing the single-writer SQLite ceiling.
12. **Real Prisma relations** for the core foreign-key-shaped fields (`Project.supervisorId`, `Submission.studentId`/`supervisorId`, `Comment.contentId`) so referential integrity moves from "enforced by hand in each API route" to "enforced by the database" — a natural companion to the networked-database migration.

## Long-Horizon / Exploratory (larger scope changes, not committed direction)

13. **Multi-institution / multi-tenant support.** The current app is deliberately single-institution (RUPP-specific seed data, copy, and department list throughout). Supporting other universities would require introducing an institution/tenant concept at the schema level and auditing every hardcoded RUPP-specific reference.
14. **A native mobile app** or a installable PWA wrapper — the responsive web UI is already thoroughly verified across mobile/tablet/laptop/desktop widths (see `PROJECTFLOW_ROADMAP.md`), which would be a reasonable foundation for a PWA manifest + service worker before considering a fully separate native app.
15. **Analytics built on pure real data**, replacing the current real-plus-synthetic-baseline blend in the weekly/monthly trend charts — worth doing once there's enough real submitted/reviewed activity volume that the numbers look meaningful without the padding.
16. **Formal defense/committee workflow support** — the `Submission.type` enum already includes `DEFENSE_REQUEST` and `FINAL_REPORT` values and the Calendar model already includes a `DEFENSE` event type, suggesting the original design anticipated a fuller defense-scheduling workflow (committee assignment, defense outcome recording, etc.) beyond what's currently built around weekly reports and proposals.
17. **Adopting `@tanstack/react-query`** (already an unused dependency) to replace the per-view `useFetch` hook, adding real caching/deduplication/background-refetch — worth revisiting if the number of views or the frequency of cross-view data reuse grows enough that redundant re-fetching becomes a noticeable problem.

## Explicitly Out of Scope (for now)

- Anything requiring Firebase (Authentication or Storage) — the project deliberately chose custom auth and local disk storage instead (see `DECISIONS.md`); adopting Firebase would be a from-scratch integration, not a configuration change.
- MySQL specifically, as opposed to any networked database in general — if/when a networked database migration happens, the choice of engine (Postgres vs. MySQL vs. something else) should be made based on the actual deployment target's ecosystem at that time, not assumed in advance.
