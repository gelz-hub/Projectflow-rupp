# Contributing to ProjectFlow

> Conventions for contributing to ProjectFlow going forward. The project has a git history (`main` branch) but its existing commits use generated identifier-style messages rather than a conventional format — this document establishes the convention to follow **from now on**, not a description of what every past commit already looks like.

## Before You Start

Read, in order:
1. `docs/PROJECTFLOW_CONTEXT.md` — what the project is.
2. `docs/PROJECTFLOW_RULES.md` — how to build it (coding standards, folder conventions, security/accessibility rules, etc. — this is the primary reference for "how do I do X in this codebase").
3. `docs/PROJECTFLOW_ROADMAP.md` — what's already done, in progress, or a known gap.
4. `worklog.md` — the detailed history of every past change and audit finding.

## Coding Conventions

Full detail lives in `docs/PROJECTFLOW_RULES.md`. The short version:
- TypeScript, strict mode, function components with hooks only, `'use client'` on every interactive file (this app has no meaningful server-component usage).
- Follow the existing folder structure: views in `src/components/views/`, shared cross-view components in `src/components/ui-shared.tsx`, generic primitives in `src/components/ui/`, API routes in `src/app/api/<resource>/route.ts`.
- Before writing a new helper or small component, grep for an existing one first — this codebase has a real history of the same helper being copy-pasted into multiple files before being consolidated (see `parseJson`/`AvatarStack` in `worklog.md`); don't repeat that pattern.
- Every icon-only button needs an `aria-label`. This has been the single most common defect found across every audit pass in this project's history — treat it as non-negotiable.
- Run `bunx tsc --noEmit` and `bun run lint` before considering any change done — both must be clean.
- Never reintroduce `typescript: { ignoreBuildErrors: true }` in `next.config.ts` — it was deliberately removed so that real type errors fail the build loudly.

## Branch Naming

No enforced branch-naming convention exists in this project's history yet. Recommended going forward, using a `type/short-description` pattern:

```
feature/review-queue-bulk-approve
fix/notification-clear-all-scope
docs/update-api-guide
chore/upgrade-prisma
```

Types: `feature`, `fix`, `docs`, `chore`, `refactor`, `test`, `security`.

## Commit Message Format

Recommended going forward (this project's existing commit history predates this convention — don't rewrite past commits to match it, just follow it for new ones):

```
<type>: <short imperative summary, ≤72 chars>

<optional body — explain WHY, not WHAT (the diff already shows what)>

Refs: worklog.md#<relevant-entry> (if applicable)
```

Example:
```
fix: link weekly-report submissions to the project's real supervisor

Submissions were being created with supervisorId hardcoded to null,
so they never appeared in any supervisor's Review Queue despite the
success toast claiming the supervisor had been notified. Also fixed
the seed data, which never populated Project.supervisorId at all.

Refs: worklog.md pre-defense-final-review entry
```

## Pull Request Checklist

Before opening a PR (or before considering a change "done" in a non-PR workflow):

- [ ] `bunx tsc --noEmit` is clean.
- [ ] `bun run lint` is clean.
- [ ] For anything touching a live user-facing flow: actually run the dev server and click through it — don't rely on types/lint alone (several real bugs in this project's history — a hardcoded-null field, a dead button, a broken seed-data link — were only ever caught by actually running the app).
- [ ] Relevant items in `docs/UI_CHECKLIST.md` have been checked for any UI-touching change.
- [ ] Any `docs/` file whose facts changed (a new API route, a schema change, a new permission, a new nav item) has been updated in the same change — not deferred.
- [ ] A new entry has been appended to `worklog.md` describing what changed and why (see `docs/PROJECTFLOW_RULES.md` §15 for the expected format — never rewrite a past entry).
- [ ] If the change is user-facing, `CHANGELOG.md` has a new entry under "Unreleased" (or a new version, if this completes a release).
- [ ] If the change affects what any role can do, `docs/PERMISSIONS.md` and `docs/FEATURE_MATRIX.md` have been updated.

## Code Review Expectations

- **Verify claims against the actual code, not the PR description.** This project's own history includes multiple cases where a fix "looked" complete at the UI layer but the actual root cause was a layer deeper (e.g. a frontend fix for a bug that was really in the seed data) — a reviewer should trace a fix to its actual root cause, not just confirm the visible symptom is gone.
- **Check for the specific recurring defect classes this project has a track record of**: missing `aria-label` on icon-only buttons, a success toast fired without checking `res.ok`, a duplicated helper/component that should have reused an existing one, a new API route with no input validation, a `password` field accidentally included in a response.
- **Prefer root-cause fixes over symptom patches.** If a reviewer suspects a fix only addresses a visible symptom, ask where the underlying cause actually is before approving.
- **Security-sensitive changes** (anything touching `src/lib/password.ts`, auth routes, or introducing a new client-supplied id used in a query) should be reviewed with `docs/SECURITY.md` open alongside the diff.
- **Don't approve a change that silently reintroduces a previously-removed anti-pattern** — check `worklog.md` if something in a diff looks like it might be undoing a documented past fix (e.g. re-adding `ignoreBuildErrors`, reintroducing a bare `JSON.parse()` instead of `parseJson`).
- Documentation-only changes (updates to `docs/*.md`) should still be reviewed for factual accuracy against the current code — an incorrect documentation update is a real regression, per this project's core principle that `docs/` must never diverge from the implementation.
