# ProjectFlow — Development Rules

> This is the permanent development guide for ProjectFlow. It codifies conventions already followed by the existing codebase (verified against real files, not aspirational) so that future work — human or AI-assisted — stays consistent with what's already there. When a rule and the existing code genuinely disagree, prefer fixing the code to match the rule only if it's low-risk; otherwise update this document to reflect reality and note the discrepancy in `worklog.md`.

## 1. Coding Standards

- TypeScript everywhere in `src/`. `strict: true` is on in `tsconfig.json`, but `noImplicitAny: false` — don't tighten this repo-wide without checking the blast radius first.
- Function components with hooks only. No class components anywhere in the codebase.
- `'use client'` at the top of every interactive component file — this app has no server components in practice; the entire UI is one client-rendered SPA shell.
- Prefer named exports for view components (`export function ProjectsView()`), paired with a `export default ProjectsView` at the bottom of view files (existing convention — keep it for consistency, don't remove the default export from files that have one).
- Keep helper types/interfaces colocated in the file that uses them unless they're genuinely shared (shared types currently live in `src/lib/store.ts` for `ViewId`/`Role`/`AuthUser`, and in `src/lib/constants.ts` for nav/content taxonomies).
- No `any` by preference, but a few existing files use `any[]` for loosely-typed API response fields (e.g., `projects: any[]` in `student-profile.tsx`'s `UserDetail`). Don't propagate new `any` usage — type new code properly even where nearby old code doesn't.

## 2. Folder Structure Conventions

- `src/app/api/<resource>/route.ts` for collection-level GET/POST; `src/app/api/<resource>/[id]/route.ts` for item-level GET/PUT/PATCH/DELETE. Nested action routes (e.g. `follow/[targetId]/unfollow`) are their own `route.ts` under an extra path segment — don't overload one route file with unrelated verbs via query-string dispatch.
- One view component per file under `src/components/views/`, named `<Thing>View` (e.g. `ProjectsView`, `ReviewQueueView`). Detail/sub-views get their own file (`project-detail.tsx`, `meeting-detail.tsx`, `student-profile.tsx`) rather than being a mode/prop of the list view.
- Shared, cross-view UI building blocks (avatar stacks, progress rings, status pills, empty states) belong in `src/components/ui-shared.tsx` — not duplicated per view. This file was created specifically to eliminate duplication found during the pre-defense-final-review pass; keep using it as the first place to check before writing a new small shared component.
- shadcn/Radix primitives stay in `src/components/ui/` untouched-by-convention (only edit them for a real, deliberate design-system change — not per-feature tweaks).
- One-off developer/maintenance scripts (seed, data migrations, generators) live in `scripts/`, run via `bun run scripts/<name>.ts`, and are **deleted after a one-time live-database fix is applied** (see §12 Database Migrations) — they are not meant to accumulate as permanent infrastructure.

## 3. UI/UX Standards

- Every list view needs three states, always: loading (skeleton/shimmer placeholders matching the eventual layout), empty (`EmptyState` from `ui-shared.tsx` with an icon, title, description, and an actionable button where relevant), and populated. Don't ship a view that only handles the happy path.
- Every destructive action (delete project, clear all notifications) requires a confirmation `AlertDialog` — never a bare button that fires immediately. Follow the pattern in `project-detail.tsx`'s delete-project flow.
- Every mutating action shows a `sonner` toast on both success and failure — never a silent failure, and never a success toast for a request that actually failed (check `res.ok` before toasting success; this was a real bug fixed in the calendar view during the production-readiness audit).
- Never fake success. If a feature genuinely isn't implemented yet, show an honest disabled state or "coming in a future update" empty state (see the Project Detail Discussion/Files tabs) — do not wire a button to a toast that claims something happened when it didn't.
- No dead buttons. Every clickable element must have a real `onClick` doing something real, or must not exist. (Two dead buttons with no handler at all were found and removed during the QA-mode sweep — don't reintroduce this class of bug.)

## 4. Responsive Design Rules

- Design for four breakpoints: Mobile (~390px), Tablet (~768px), Laptop (~1366px), Desktop (~1920px+). Tailwind's default breakpoint scale is used as-is (`sm/md/lg/xl`) — don't invent custom breakpoints.
- Any row of controls that can overflow on narrow viewports (tab lists, kanban columns, filter chips) must be wrapped in `overflow-x-auto` (with the project's `scrollbar-thin`/`no-scrollbar` utility classes as appropriate) rather than allowed to force page-level horizontal scroll. Page-level (`document.documentElement.scrollWidth > window.innerWidth`) horizontal scroll is a bug, full stop — it was audited to zero occurrences as of the responsive-audit pass; keep it that way.
- Multi-column layouts (dashboards, calendar's 4-column grid, modal two-column field groups) must collapse to a single stacked column below the `lg` breakpoint using Tailwind's grid utilities, not custom media queries.
- Every icon-only button (`size="icon"` with no visible text) **must** have an `aria-label`. This is both an accessibility requirement and a practical one — icon-only buttons without a label are unreachable by automated tests and screen readers alike (multiple real instances of this exact bug were found and fixed across three separate audit passes).

## 5. Component Reuse Guidelines

- Before writing a new helper function or small component, grep for it first. `parseJson<T>()` (in `src/lib/utils.ts`) and `AvatarStack` (in `src/components/ui-shared.tsx`) both exist today specifically because the same code was independently copy-pasted into 11 and 2 files respectively before being consolidated — don't recreate that problem.
- JSON-string columns (`teamMembers`, `tags`, `agenda`, `participants`, `skills`, `languages`, etc. — see `DATABASE_GUIDE.md`) must always be read through `parseJson(value, fallback)`, never a bare `JSON.parse()` — a bare parse throws on malformed/empty data and crashes the render.
- Reuse `ui-shared.tsx` exports (`ProgressRing`, `StatusPill`, `SmartImage`, `EmptyState`, `SectionHeading`, `AvatarStack`, `AnimatedCounter`, `Sparkline`) instead of rebuilding equivalents inline.
- Reuse the shadcn primitives in `src/components/ui/` for anything dialog/dropdown/form-control shaped. Don't hand-roll a modal with raw `fixed inset-0` divs when `Dialog`/`AlertDialog` already exist.

## 6. TypeScript Standards

- `strict: true` stays on. Don't disable it to unblock a feature — fix the actual type error, or as a last resort narrow the specific line with a targeted cast, not a file-wide `@ts-nocheck`.
- Never re-introduce `typescript: { ignoreBuildErrors: true }` in `next.config.ts`. It was there, it silently masked real build failures, and it was deliberately removed in the pre-defense-final-review pass specifically so that `next build` fails loudly on real type errors. If a third-party or scratch directory causes unrelated build failures, exclude that directory in `tsconfig.json` (as was done for `examples/` and `mini-services/`) — don't paper over it by disabling type-checking for the whole app.
- Prefer explicit interface/type declarations for API response shapes in each view file (the existing convention — every view declares its own `interface Project`/`interface Meeting`/etc. matching what that view actually reads from the API) over importing a single monolithic shared type. This repo intentionally keeps view-local types even when they overlap with another view's type for the same underlying model, because different views read different subsets of fields.
- Run `bunx tsc --noEmit` before considering any change done. It must return clean.

## 7. API Standards

- Every route handler is a plain exported `GET`/`POST`/`PUT`/`PATCH`/`DELETE` async function in a `route.ts` file — no custom API framework, no tRPC.
- Validate required fields explicitly and return `NextResponse.json({ error: '...' }, { status: 400 })` with a human-readable message listing which fields are required. This is the established pattern (see `projects/route.ts`, `meetings/route.ts`, `comments/route.ts`) — follow it for any new route rather than letting Prisma throw an unhandled 500 for a missing required field.
- When a route accepts a foreign-key-shaped id from the client (e.g. `supervisorId`, `departmentId`, `contentId`), verify the referenced row actually exists and return 400/404 before using it — don't trust it blindly. This was a real, fixed gap (`comments`, `projects` both verify now); apply the same standard to any new relation-shaped input.
- Never trust client-supplied display fields for data the server can derive from a verified relation (e.g. a project's `supervisorName`/`supervisorAvatar` are always re-resolved server-side from the verified `supervisorId`, never taken from the request body as-is).
- Return the created/updated row wrapped as `{ item: ... }` (the dominant convention) — a few older routes (`comments`, `contents`) return the raw object instead; don't perpetuate that inconsistency in new routes, wrap them.
- Existence-check before mutating a resource by id when practical (404 rather than an unhandled Prisma "record not found" 500). Some existing routes (`calendar` PUT/DELETE, `notifications` single-id actions) don't yet do this — treat it as a known gap, not a pattern to copy.
- No authentication middleware exists. Until one is added (see Security below and the Roadmap), assume every route is effectively public — do not add a feature that depends on a route being protected without also adding that protection.

## 8. Database Standards

> See **[`DATABASE_GUIDE.md`](./DATABASE_GUIDE.md)** for the full schema reference and ER diagram; this section covers working conventions only.

- Schema changes go through `prisma/schema.prisma`, applied with `bun run db:push` (schema-push workflow — this project does **not** use `prisma migrate`/a migrations folder, despite `db:migrate`/`db:reset` scripts existing in `package.json`). Keep using `db push` for consistency with the existing schema history.
- JSON-in-a-string-column is the established pattern for one-to-many-ish data that doesn't need to be queried relationally (`teamMembers`, `tags`, `participants`, `agenda`, `skills`, `languages`, `gallery`, `attachments`, `actionItems`). Don't normalize these into real relational tables without a specific reason — it's a deliberate simplicity tradeoff for this project's scale, documented here so it isn't "fixed" by accident.
- No `@relation` fields exist anywhere in the schema — every cross-model reference is a plain unconstrained `String`/`String?` column. Don't assume referential integrity is enforced by the database; enforce it in the API layer (existence checks) as described above.
- Never return the `User.password` field from any API response. Always pass `omit: { password: true }` on `db.user.findMany`/`findUnique` calls that could reach a client — this exact leak was a Critical finding, fixed everywhere it existed, and must not regress.
- Run one-off live-database corrections as a small script in `scripts/`, run once via `bun run scripts/<name>.ts`, then **delete the script** — do not leave migration-shaped scratch scripts lying around permanently (see §12).
- Never run `prisma migrate reset` (or any equivalent full-database wipe) without explicit, current-message user consent — Prisma's own AI-safety guard will refuse this and require it, and that refusal should be respected, not routed around.

## 9. Performance Guidelines

- Known, accepted-for-now performance debt (do not "fix" silently as a side effect of an unrelated task — it's tracked in the Roadmap): `db.project.findMany()` with no `where` clause in `analytics/route.ts` and `users/[id]/route.ts`, and `db.conversation.findMany()` with no `where` clause in `conversations/route.ts`, all load the full table and filter in JavaScript. This is acceptable at the current demo-data scale (dozens of rows) but must not be copied into new routes without a `where` filter or pagination if the underlying table can grow large.
- Use `take`/`limit` query params on list endpoints where the existing pattern already supports it (`projects`, `contents`, `search`) rather than fetching unbounded result sets.
- Prefer the existing `useFetch` hook over introducing a new data-fetching abstraction. If genuine caching/dedup/background-refetch is needed later, evaluate adopting `@tanstack/react-query` properly (it's already a dependency but unused) rather than half-adopting it alongside `useFetch`.
- Keep `next.config.ts`'s `output: "standalone"` — it's what the `build`/`start` scripts assume when copying `.next/static` and `public/` into the standalone output.

## 10. Accessibility Guidelines

- Every icon-only interactive element needs `aria-label` (see §4 — this is both a responsive and an accessibility rule, repeated because it has been the single most common bug class found across every audit pass in this project's history).
- Prefer semantic elements and Radix primitives (which ship correct ARIA roles) over raw `<div onClick>` for anything that behaves like a button, link, or form control.
- Maintain visible focus states — don't strip `focus-visible` styles from shadcn primitives.
- Color must not be the only signal for status (the existing `StatusPill`/badge components pair color with a text label — keep that pairing for any new status indicator).

## 11. Security Practices

> See **[`SECURITY.md`](./SECURITY.md)** for the full, detailed security posture (authentication, authorization, password handling, session management, SQLi/XSS/CSRF, env vars, file upload security). This section is the development-rules-level summary.

- **Passwords**: always hash with `hashPassword`/`verifyPassword` from `src/lib/password.ts` (scrypt + per-password random salt + constant-time comparison). Never compare plaintext, never log a password, never add a "reset to plaintext for testing" shortcut.
- **Never leak `password` in an API response.** Apply `omit: { password: true }` on any Prisma query touching `User` that could reach the client.
- **Known, documented architectural gap — do not treat as solved:** there is no server-verified session anywhere in this app. `x-user-id` (used by `auth/me` and the `follow` routes) is a client-supplied, unverified HTTP header — trivially spoofable. All authorization today is enforced client-side only, via `canAccess()`/`ROLE_VIEWS` in `src/lib/store.ts`. Do not build a feature whose security depends on server-side identity verification without first adding a real session/JWT layer — and if you do add one, update this document and `SYSTEM_ARCHITECTURE.md` immediately, since a large amount of downstream documentation (and this rule) currently assumes it doesn't exist.
- **`next-auth` is an unused, installed-but-unwired dependency.** Don't assume it's providing any protection — it isn't wired to anything. Either wire it up properly (and update this document) or remove it; don't leave code that half-relies on it existing.
- Validate and existence-check any client-supplied id before using it in a mutation (see API Standards above) — this is a security practice as much as a correctness one, since it's the only real gate against a client operating on data it shouldn't reach, given there is no session layer.
- Validate file uploads by extension allowlist and size cap (already implemented in `upload/route.ts`) — never trust a client-supplied MIME type or original filename for anything security-sensitive; the server already generates its own UUID filename, keep doing that for any new upload path.
- No secrets belong in the repo. The only environment variable in use is `DATABASE_URL` (a local SQLite file path) — if a future feature introduces a real secret (an API key, a session signing secret), it goes in `.env` (already gitignored) and is read via `process.env`, never hardcoded.

## 12. Animation Guidelines

Follow the timing conventions already documented inline in `src/app/globals.css` under "ANIMATION PHILOSOPHY" — don't invent new timings ad hoc:

| Interaction | Duration | Notes |
|---|---|---|
| Page/view transition | 250ms | fade + 6px vertical shift |
| Card hover | 200ms | ~4px lift |
| Button press | 150ms | scale 1.02 → 0.98 |
| Input focus | 200ms | |
| Modal open/close | 200ms | fade + 10px slide |
| Toast enter | 250ms | slide from right |
| Skeleton shimmer | 1.5s loop | |
| Progress bar fill | 700ms | |

Use Framer Motion (`motion.div` with `initial`/`animate`/`transition`) for anything beyond a CSS `:hover`/`:focus` transition — it's the established library throughout `views/*` and `ui-shared.tsx`. Don't introduce a second animation library.

## 13. Development Workflow

1. Read `docs/PROJECTFLOW_CONTEXT.md`, `docs/PROJECTFLOW_RULES.md` (this file), `docs/PROJECTFLOW_ROADMAP.md`, and `worklog.md` before starting any non-trivial task (see "Instructions for Claude" below).
2. Make the change.
3. Run `bunx tsc --noEmit` and `bun run lint` — both must be clean.
4. For anything touching a live user-facing flow, actually exercise it (dev server + manual or browser-automation click-through) rather than relying on types/lint alone — several real bugs in this project's history (a hardcoded-null field, a dead button, a broken seed-data linkage) were only ever caught by actually running the app, not by static analysis.
5. Append a new dated entry to `worklog.md` describing what changed and why (see §15 below) — this is not optional, it's the project's primary historical record.

## 14. Bug Fixing Policy

- Root-cause, don't patch symptoms. The `supervisorId: null` bug looked like a one-line frontend fix but the actual root cause was two layers deeper in the seed data — both layers were fixed, not just the visible one.
- When a bug is found, check whether the same bug pattern exists elsewhere before considering it fixed (e.g., after finding one dead icon-button, the same audit pass grepped for the same missing-`aria-label` pattern across the whole codebase).
- Prefer removing a broken/fake feature over leaving it lying around looking functional. A button that fakes success is worse than no button.
- Don't fix a bug by suppressing the error (disabling type-checking, swallowing an exception with an empty catch) unless that specific suppression is the deliberate, documented design (e.g. the intentionally-permissive JSON-parse-with-fallback pattern).

## 15. Documentation Standards

- `worklog.md` is append-only. Every completed task gets a new `---`-delimited section with a `Task ID`, `Agent`, `Task` one-liner, a `Work Log` narrating what was found/changed/verified, and (for larger passes) a `Stage Summary`. Never rewrite or delete a past entry — if something documented there turns out to be wrong, add a new entry correcting it.
- The `docs/` folder (this set of files) is the **synchronized, current-state** reference — unlike `worklog.md`'s chronological log, these documents should always reflect the codebase *as it is right now*. Whenever a change alters something a `docs/` file describes (a new API route, a new role permission, a schema change, a new nav item), update the relevant `docs/` file in the same task, not "later."
- Do not document a feature, endpoint, or table that doesn't exist in the code. If something is partially built or intentionally stubbed, say so explicitly (see the Context doc's "Honest Coming-Soon Items").

## 16. Rules for Adding New Features

- Check `docs/PROJECTFLOW_ROADMAP.md` first — is this already listed as a known gap or future enhancement? If not, consider whether it belongs there before building it ad hoc.
- New views get a new `ViewId` entry in `src/lib/store.ts`, a `NAV_ITEMS` entry in `src/lib/constants.ts` (with the correct `group`), and an entry in the relevant role(s)' `ROLE_VIEWS` array — a view that exists but isn't in `ROLE_VIEWS` for any role is unreachable through navigation.
- New API routes follow the folder/validation/response conventions in §7 above.
- New database fields/models go through `prisma/schema.prisma` + `db push`, follow the existing no-`@relation` convention unless there's a specific reason to deviate (and if you do introduce a real relation, note the deviation in this file).
- Do not add a feature that requires a real server session without first building one (see Security).
- Update `docs/FEATURE_MATRIX.md` and `docs/PERMISSIONS.md` if the new feature changes what any role can do.

## 17. Rules for Modifying Existing Features

- Read the existing view/route fully before changing it — several past bugs came from a change made without noticing an adjacent, already-correct pattern nearby (e.g. the `parse<T>` helper existing in 11 places because each was written independently instead of one being found and reused).
- Preserve the existing visual design unless a redesign is explicitly requested. Multiple past tasks were scoped as "improve X without redesigning the UI" — default to that posture unless told otherwise.
- If a change affects seed data (`scripts/seed.ts`), remember the live dev database (`db/custom.db`) was seeded from an earlier version of that script and will not automatically reflect a script change — either provide a safe, targeted one-off migration script (see §12) or clearly tell the user a reseed is needed and why.

## 18. Rules for Deleting Code

- Before deleting a component/function, grep for all its usages across `src/` — don't assume a single call site.
- If deleting reveals a now-unused import, remove the import too (verified via `bunx tsc --noEmit` / `bun run lint`, both of which catch unused imports as configured in this project).
- Dead code with zero call sites (confirmed via grep) should be deleted outright, not commented out or left "just in case" — two such dead blocks (`AvatarStack` in `project-detail.tsx`, `parse<T>` in `dashboard.tsx`/`news.tsx`) were removed this way during the pre-defense-final-review pass.
- Don't delete a `worklog.md` entry, ever — see §15.

## 19. Rules for Database Migrations

- This project uses `prisma db push`, not `prisma migrate` — there is no migrations folder to keep in sync. Run `bun run db:push` after any `schema.prisma` change, then `bun run db:generate` if the Prisma Client types need refreshing (usually automatic).
- Never run `prisma migrate reset` or any full-database-wipe command without the current user explicitly consenting to it in the current conversation — Prisma's own tooling will refuse this for an AI agent and require exactly that, by design. Respect the refusal.
- For a schema change that needs existing rows backfilled/corrected, write a small one-off script in `scripts/`, run it once against the live `db/custom.db`, verify the result via the API, and then delete the script — this is the established pattern (used for the password-hashing migration and the project supervisorId/teamMembers correction), not a full reseed.
- If a genuine full reseed is ever appropriate, that decision belongs to the user, not to an automated task — ask first.

## 20. Git Commit Conventions

This repository does have git history (a `main` branch with prior commits), but that history's commit messages are generated-identifier-style, not conventional-commit-style — most of this project's actual engineering narrative lives in `worklog.md`, not in commit messages. Going forward, follow standard practice for new commits: imperative mood subject line, a body explaining *why* rather than *what* (the diff already shows what), and reference the relevant `worklog.md` entry or `docs/` file updated alongside the change (see `docs/CONTRIBUTING.md` for the full convention and examples). Do not commit `.env`, `db/custom.db`'s working state casually (check whether the demo database is meant to be versioned before committing changes to it), or any generated `.next/`/`download/`/`public/uploads/` artifacts (all already gitignored).

---

## Instructions for Claude

Before every development task on ProjectFlow, automatically read, in this order:

1. `docs/PROJECTFLOW_CONTEXT.md` — what the project is, who it's for, what's actually built.
2. `docs/PROJECTFLOW_RULES.md` — this file — how to build it.
3. `docs/PROJECTFLOW_ROADMAP.md` — what's done, in progress, and known-broken right now.
4. `worklog.md` — the detailed chronological history of every past change, bug, and audit finding.

Then proceed with the task, following the rules above.

When the task is complete:
1. Run `tsc --noEmit` and `lint` clean (and `next build` for anything touching build config or a wide-reaching change).
2. Append a new entry to `worklog.md`.
3. Add an entry to `CHANGELOG.md` (under `[Unreleased]`, or a new version section).
4. Update `docs/PROJECTFLOW_ROADMAP.md` if the task moved a module between Completed/In Progress/Not Started, resolved a piece of technical debt, or changed the completion percentage.
5. Update any other `docs/` file whose facts changed (a new/changed API route → `API_GUIDE.md`; a schema change → `DATABASE_GUIDE.md`; a permission/role change → `PERMISSIONS.md` and `FEATURE_MATRIX.md`; a resolved known issue → `KNOWN_ISSUES.md`; etc.).

Documentation and the codebase must never be allowed to diverge — treat a stale `docs/` file as a bug, not a chore to defer.
