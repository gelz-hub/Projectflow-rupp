# ProjectFlow — Master Documentation Index

**Project**: ProjectFlow — Final Year Project Management System
**Organization**: Royal University of Phnom Penh (RUPP)
**Status**: ~92% complete · Readiness score 9/10 (as of the `pre-defense-final-review` entry in `worklog.md`)

This `docs/` folder is the **single source of truth** for ProjectFlow's context, rules, roadmap, and technical reference. Every document here is derived directly from the actual codebase — no invented features, endpoints, tables, or workflows. Where something is partially built or intentionally stubbed, the relevant document says so explicitly rather than glossing over it.

`docs/` is a **living** reference — it should stay synchronized with the codebase as it evolves (see `PROJECTFLOW_RULES.md` §15 Documentation Standards). `worklog.md` (at the repo root) remains the append-only chronological history of *how* the project got to its current state; these documents describe *what the project currently is*.

## How to use this index

If you're starting any new work on ProjectFlow, read in this order: **Context → Rules → Roadmap → worklog.md** (this is codified as a standing instruction at the bottom of `PROJECTFLOW_RULES.md`). Then consult the specific reference document below relevant to the area you're touching.

## Documents

| # | Document | What it covers |
|---|---|---|
| 1 | [MASTER_INDEX.md](./MASTER_INDEX.md) | This file — table of contents and reading guide. |
| 2 | [PROJECTFLOW_CONTEXT.md](./PROJECTFLOW_CONTEXT.md) | Project overview, vision, mission, goals, scope, target users, roles, core workflows, business rules, tech stack, architecture summary, folder structure. **Start here.** |
| 2a | [SRS.md](./SRS.md) | Software Requirements Specification: problem statement, objectives, scope, functional/non-functional requirements, user stories, feasibility study, conclusion — written from the real implementation. **Flags that the existing generated proposal document (`scripts/generate-proposal.js`) describes a different, superseded pre-implementation tech stack (Firebase/MySQL/Bootstrap) and should be updated to match.** |
| 3 | [PROJECTFLOW_RULES.md](./PROJECTFLOW_RULES.md) | The permanent development guide: coding standards, folder conventions, UI/UX/responsive/accessibility/security/animation rules, API and database standards, git conventions, and the standing "Instructions for Claude." **Read before making any change.** |
| 4 | [PROJECTFLOW_ROADMAP.md](./PROJECTFLOW_ROADMAP.md) | Completion percentage, current milestone, completed/in-progress/not-started modules, technical debt, known issues, future enhancements, release checklist, next priorities. |
| 5 | [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | The actual UI system: color palette (both the OKLCH app theme and the separate hex-based marketing theme), typography, grid, breakpoints, spacing, radius, shadows, icons, buttons, cards, forms, tables, dashboard layout, navigation, sidebar, motion, accessibility. |
| 6 | [SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md) | Complete architecture with Mermaid diagrams: system overview, frontend/backend/database architecture, authentication flow, authorization/RBAC, request flow, file upload flow, state management, error handling, security architecture, deployment architecture, external services, environment variables, performance/scalability considerations, current limitations, component diagram, deployment diagram, permission flow. |
| 6a | [UML_DIAGRAMS.md](./UML_DIAGRAMS.md) | The complete formal UML set for the FYP report: Use Case, Activity, Sequence (login + submission/review + file upload), Class, ER, Data Flow (Level 0 + 1), Deployment, Component, and State diagrams (Project/Submission/CalendarEvent) — all in one place, cross-referencing `SYSTEM_ARCHITECTURE.md`/`DATABASE_GUIDE.md` as canonical where a diagram is reproduced from there. |
| 6b | [UML_INDEX.md](./UML_INDEX.md) | A navigable index into `UML_DIAGRAMS.md`: which diagram answers which report question, a suggested figure-numbering scheme, and a quick lookup table. |
| 7 | [DATABASE_GUIDE.md](./DATABASE_GUIDE.md) | Full Prisma schema reference, ER diagram, model-by-model detail, CRUD/relationship matrix, explicit notes that MySQL and Firebase Auth are **not** used, database-level permissions (none — enforced in app code only), future improvements. |
| 8 | [API_GUIDE.md](./API_GUIDE.md) | Every implemented API endpoint (~30 routes), documented with method, purpose, auth (spoiler: none anywhere), validation, request shape, response shape, and error responses. |
| 9 | [PERMISSIONS.md](./PERMISSIONS.md) | Every permission for Student, Supervisor, and Administrator: allowed actions, restricted actions, accessible modules — with the critical caveat that all enforcement is client-side only. |
| 10 | [FEATURE_MATRIX.md](./FEATURE_MATRIX.md) | A single table: every module × every role × real implementation status (full / partial-with-caveat / honest placeholder). |
| 11 | [UI_CHECKLIST.md](./UI_CHECKLIST.md) | A reusable QA checklist: responsive, loading/error/empty states, validation, accessibility, performance, security, cross-browser, UI consistency. Copy into a PR or run through before a demo. |
| 12 | [TESTING_GUIDE.md](./TESTING_GUIDE.md) | How to manually test every module (there is no automated test suite) — step-by-step, using the real demo accounts, for Auth, Dashboard, Projects, Review Queue, Meetings, Calendar, Notifications, Analytics, Profile, Documents, and responsive testing. |
| 13 | [SECURITY.md](./SECURITY.md) | The honest security posture: authentication, authorization (client-side only), password handling, session management (none exists), validation, SQLi/XSS/CSRF, env var management, file upload security. |
| 14 | [DEPLOYMENT.md](./DEPLOYMENT.md) | Local setup, env vars, database setup, Firebase (not used, explained why), Prisma workflow, GitHub, Vercel (not currently compatible as-is — explained), production deployment, troubleshooting. |
| 15 | [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md) | Complete from-scratch setup walkthrough, prerequisites through first login. |
| 16 | [DECISIONS.md](./DECISIONS.md) | Why Next.js, why SQLite (not MySQL), why custom auth (not Firebase Auth), why local storage (not Firebase Storage), why this UI design, why the three roles, and other implementation decisions. |
| 17 | [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) | Every known limitation, disclosed honestly, organized by architectural / data / feature-completeness / non-functional. |
| 18 | [FUTURE_SCOPE.md](./FUTURE_SCOPE.md) | Realistic future improvements, organized near/mid/long-horizon, grounded in what's actually built. |
| 19 | [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) | A complete, timed presentation walkthrough (login → student → supervisor → admin → analytics → reports → logout) using only real, working features. |
| 20 | [CONTRIBUTING.md](./CONTRIBUTING.md) | Coding conventions, branch naming, commit message format, PR checklist, code review expectations. |
| 21 | [DOCUMENTATION_AUDIT_REPORT.md](./DOCUMENTATION_AUDIT_REPORT.md) | The most recent full cross-check of every `docs/` file against the live codebase: findings, fixes applied, and what was specifically re-verified as correct. Re-run this audit (and append a new dated report, don't overwrite this one) whenever the documentation set is significantly extended or the codebase changes materially. |
| 22 | [FINAL_REPORT_GUIDE.md](./FINAL_REPORT_GUIDE.md) | Maps every FYP final-report chapter to the `docs/` file(s) that already contain accurate source material, flags the one correction needed before using `scripts/generate-proposal.js`'s output, and gives a pre-submission writing checklist. |
| 23 | [QUALITY_AUDIT_REPORT.md](./QUALITY_AUDIT_REPORT.md) | The comprehensive polishing-stage quality audit: UI/UX, code quality, backend, database, documentation, and user-workflow findings, what was fixed automatically, what remains (Medium/Low), and the updated completion percentage / readiness score. |

## Related files outside `docs/`

- **`README.md`** (repo root) — project overview, features, tech stack, installation, and quick-start for anyone landing on the repo for the first time.
- **`CHANGELOG.md`** (repo root) — version history, updated whenever a feature/fix is completed (see "Keeping this documentation set accurate" below).
- **`worklog.md`** (repo root) — the chronological, append-only engineering log. The authoritative history of every bug found, every fix made, and every audit performed. Consult it for *why* something is the way it is; consult `docs/` for *what it currently is*.
- **`prisma/schema.prisma`** — the live database schema (mirrored/explained in `DATABASE_GUIDE.md`).
- **`src/lib/store.ts`** / **`src/lib/constants.ts`** — the live source of navigation/role/permission logic (mirrored/explained in `PERMISSIONS.md` and `FEATURE_MATRIX.md`).

## Keeping this documentation set accurate

Whenever a change to ProjectFlow alters a fact recorded in one of these documents — a new API route, a schema change, a new role permission, a new nav item, a resolved piece of technical debt — update the relevant `docs/` file **in the same task**, not as separate follow-up work. This documentation set has no value as a source of truth if it's allowed to drift from the real implementation.

**Standing process, every time a feature or fix is completed:**
1. Update `worklog.md` (new dated/task entry — never rewrite a past one).
2. Update `CHANGELOG.md` (add an entry under `[Unreleased]`, or a new version section).
3. Update `docs/PROJECTFLOW_ROADMAP.md` (move the item between Completed/In Progress/Not Started, update the completion percentage if it materially changed).
4. Update any other `docs/` file whose facts changed (`API_GUIDE.md` for a new/changed route, `PERMISSIONS.md`/`FEATURE_MATRIX.md` for a permission change, `DATABASE_GUIDE.md` for a schema change, `KNOWN_ISSUES.md` if something listed there was resolved, etc.).

**Documentation and codebase must never be allowed to diverge.** If a document and the code disagree, that is itself a bug — fix the document (or the code, if the document was actually right and the code regressed) in the same pass you notice the mismatch.

**Standing instruction, before every development task:**
1. Read `docs/PROJECTFLOW_CONTEXT.md`
2. Read `docs/PROJECTFLOW_RULES.md`
3. Read `docs/PROJECTFLOW_ROADMAP.md`
4. Read `worklog.md`
