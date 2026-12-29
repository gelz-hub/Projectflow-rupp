# ProjectFlow — Security

> An honest account of ProjectFlow's real security posture: what's actually implemented, what's genuinely absent, and why. This document does not describe an idealized target architecture — it describes the code as it exists today, cross-referenced with `SYSTEM_ARCHITECTURE.md` §10 and `PROJECTFLOW_RULES.md` §11. **Read this before treating ProjectFlow as ready for any deployment beyond a university demo.**

## 1. Authentication

- **Mechanism**: `POST /api/auth/login` (`src/app/api/auth/login/route.ts`). The client submits `{ email, password, rememberMe? }`; the server looks up the `User` by email, verifies the password (see §3), and — if the user's `role` is one of `STUDENT | SUPERVISOR | ADMIN` (403 otherwise) — returns the user object (without the password) **and sets a signed session cookie**.
- **A real session is now issued.** `src/lib/session.ts` signs an HS256 JWT (via `jose`) containing the user id and role, set as an httpOnly, `sameSite: 'lax'` cookie (`secure` in production), with a 1-day expiry by default or 30 days if `rememberMe` was set. `GET /api/auth/me` verifies this cookie server-side (`verifySessionToken`) rather than trusting anything client-supplied. `POST /api/auth/logout` clears it.
- **`src/proxy.ts`** (Next.js 16's middleware-equivalent file convention) runs on every `/api/*` request: it verifies the session cookie, strips any client-supplied `x-user-id`/`x-user-role` headers, and re-attaches server-verified ones for route handlers to trust. Any mutating request (POST/PUT/PATCH/DELETE) without a valid session is rejected with 401 before reaching a route handler.
- **`next-auth` is still installed as a dependency but is not used anywhere.** A custom JWT-cookie implementation was built instead (see above) rather than integrating `next-auth`'s provider/adapter model, to avoid a much larger architectural change. Don't assume `next-auth` itself provides any protection.
- The `x-user-id` header pattern used by a couple of routes (`follow`) is now moot for anything behind `src/proxy.ts` — that header is stripped and replaced with the verified value whenever a session exists; it is only ever unset (not attacker-controlled) when no session exists.
- **Practical implication**: authentication now provides real, ongoing, server-verifiable proof of identity for subsequent requests, closing the previous single largest gap. What remains open is *authorization coverage* (§2) — not every route yet checks the verified identity's role.

## 2. Authorization

- **Enforced client-side** (`canAccess(role, view)`/`ROLE_VIEWS` in `src/lib/store.ts`, unchanged — controls which views render) **and, for the routes covered so far, server-side** via `src/lib/auth-server.ts::requireRole()`, which reads the identity `src/proxy.ts` verified and attached.
- **Server-side role checks are applied to**: `POST /api/users` (ADMIN), `POST /api/contents` (ADMIN), `PATCH /api/submissions` (SUPERVISOR/ADMIN), all mutating `/api/proposals` routes (role + stage + ownership checks), and `PATCH /api/users/[id]` (ADMIN, for supervisor assignment).
- **Not yet exhaustive.** Routes this pass's features didn't touch — e.g. `PUT /api/users/[id]/profile` (no ownership check: any authenticated caller can edit any user's profile fields), `PUT`/`DELETE /api/projects/[id]`, `PATCH /api/calendar` — still perform no server-side role or ownership check. A caller with *any* valid session (any role) can still call these successfully regardless of whether their role should permit it. This is a real, narrowed-but-not-closed gap — see `PROJECTFLOW_ROADMAP.md`'s Next Priorities for the planned full sweep.

## 3. Password Handling

- **Hashing**: `src/lib/password.ts`, built entirely on Node's built-in `crypto` module — no bcrypt/argon2 dependency.
  - `hashPassword(plain)`: generates a random 16-byte hex salt, derives a 64-byte key via `scryptSync(plain, salt, 64)`, stores as `"salt:hash"` (hex).
  - `verifyPassword(plain, stored)`: splits the stored value, re-derives the key with the same salt, and compares using `timingSafeEqual` — a **constant-time comparison**, deliberately chosen to avoid timing-attack side channels.
- **Never stored or logged in plaintext.** The original three demo accounts were seeded with plaintext passwords at one point in this project's history; this was identified as a Critical finding, fixed (passwords hashed going forward, and the three existing live rows migrated in place), and must not regress — see `PROJECTFLOW_RULES.md` §11 and `worklog.md`'s `production-readiness-audit` entry.
- **Never returned by any API response.** Every Prisma query that could return a `User` row to a client uses `omit: { password: true }` (`GET /api/users`, `GET /api/users/[id]`, `GET /api/departments/[id]`'s faculty/student sub-lists). This was also a real, fixed Critical leak — verify this `omit` is present on any new query touching `User`.
- **A forgotten password** is reset with a code sent to the person's connected Telegram (`src/lib/password-reset.ts`), or by the admin under Users, Edit. The code has 8 random digits, works once within 10 minutes and allows 5 tries; 5 codes an hour at most. These limits are in the database. The code is stored as an HMAC with `SESSION_SECRET`, because a plain hash of 8 digits is quickly guessed. Both routes give the same answer for an unknown email, an account without Telegram and a removed person, and the code is sent after the answer, so its timing tells nothing either.
- **Connecting Telegram asks for the password**, because reset codes go there. An open session on a shared computer is not enough to connect another Telegram and take over the account.

## 4. Session Management

A real session now exists, built without `next-auth`:
- `src/lib/session.ts` signs and verifies an HS256 JWT via `jose`, keyed by `SESSION_SECRET` (falls back to an insecure dev default if unset — **`SESSION_SECRET` must be set to a real random value before any production deployment**, see §9).
- The JWT is set as an httpOnly, `sameSite: 'lax'` cookie on login (`secure` in production), expiring in 1 day by default or 30 days with "remember me."
- `src/proxy.ts` verifies this cookie on every `/api/*` request and rejects unauthenticated mutations with 401.
- There is no server-side session *store* (Redis, DB-backed session table) — the JWT itself is the credential, self-contained and stateless. Logout only clears the cookie in that browser.
- To end sessions from the server, the cookie carries `User.sessionVersion` and `src/proxy.ts` compares it with the database. A password reset, and a new password from the admin, raise the number, which ends every earlier sign-in of that person. There is no "log out all devices" button yet.
- Since 2026-12-29 `src/proxy.ts` also looks up the person on each request (`src/lib/active-user.ts`, kept for 10 seconds): a removed person is signed out and a changed role counts at once. With several servers it can take those 10 seconds.

## 5. Validation

- Validation is applied **per-route, by hand, inline** — there is no shared schema-validation middleware, despite `zod` being a listed dependency (it is not used anywhere in the API layer as of this writing).
- Most routes validate required fields and return a `400` with a descriptive message on failure (see `API_GUIDE.md` for the exact per-route breakdown — coverage is good but not universal; e.g. `POST /api/submissions` does not existence-check the `supervisorId` it's given, unlike `POST /api/projects`, which does).
- Foreign-key-shaped input (a `supervisorId`, `departmentId`, `contentId` sent by the client) is existence-checked before use on the routes that have been hardened (`projects`, `comments`) — this pattern should be extended to any new route accepting a relation-shaped id, per `PROJECTFLOW_RULES.md` §7.
- Numeric ranges (`progress` 0–100) and enum-shaped strings (`status`) are validated against their allowed set on the `projects` routes.
- **Not every route existence-checks before mutating by id** — `calendar`'s PUT/DELETE and the single-id `notifications` PATCH actions will throw an unhandled Prisma error (surfacing as a generic 500) if given an id that doesn't exist, rather than a clean 404. Low practical risk today (ids in the UI always come from a real fetched list) but a defense-in-depth gap.

## 6. SQL Injection Prevention

**Not a practical risk in this codebase.** Every database access goes through Prisma Client's query builder (`db.<model>.findMany/findUnique/create/update/delete(...)`), which parameterizes all values — no raw SQL string concatenation exists anywhere in `src/`. The one place "search"-like filtering happens (`GET /api/search`, using `contains` filters) still goes through Prisma's builder, not a hand-built query string.

## 7. XSS Prevention

- React's default JSX escaping handles the overwhelming majority of rendered content automatically.
- **`dangerouslySetInnerHTML` appears in exactly one place**: the shadcn `chart.tsx` primitive (`src/components/ui/chart.tsx`), which injects CSS custom properties derived from a **developer-supplied chart config object**, not user-supplied text — low risk, and it's third-party shadcn boilerplate, not app-specific code.
- News article bodies are rendered through a small hand-written Markdown-subset renderer (`renderBody()` in `news-detail.tsx`) that builds React elements from parsed text blocks rather than injecting raw HTML — it does not use `dangerouslySetInnerHTML`.
- User-generated content (comments, messages, profile bios) is rendered as plain text through normal JSX interpolation, which is auto-escaped.

## 8. CSRF Considerations

A cookie-based session now exists (§4), so this is no longer a moot question. Current mitigation: the session cookie is set `sameSite: 'lax'`, which browsers do not attach to cross-site POST/PUT/PATCH/DELETE requests (only top-level navigations) — this blocks the classic form-based CSRF vector against every mutating API route. **What is not yet in place**: an explicit anti-CSRF token on state-changing requests, which would be defense-in-depth beyond `sameSite=lax`. Given the app is not currently deployed to a domain that also hosts attacker-controlled content, `sameSite=lax` is a reasonable interim mitigation, but a dedicated CSRF-token pass should happen before any production deployment with untrusted users.

## 9. Environment Variable Management

- **Two environment variables now exist**: `DATABASE_URL` (a local SQLite file path, not a secret) and `SESSION_SECRET` (the JWT signing key for `src/lib/session.ts`). `SESSION_SECRET` **is** a real secret — if unset, the code falls back to a hardcoded insecure default (`rupp-projectflow-dev-secret-do-not-use-in-production`), which is fine for local development but **must** be overridden with a long random value in any shared or production environment, or every session token becomes forgeable.
- Firebase scaffolding env vars (`NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_*`) also exist as placeholders — see `ENVIRONMENT_SETUP.md`. They are unused by any shipped feature today.
- `.env` is git-ignored (confirmed in `.gitignore`).
- **If a future feature introduces another real secret**, it must go in `.env` (never hardcoded in source), and this document should be updated to reflect the new variable and its handling.

## 10. File Upload Security

Used for proposals, reports, project files, chat and profile photos. The rules are in `src/lib/uploads.ts`.

- **Who may upload**: signed-in people, 20 files a minute each.
- **Allowed files**: 16 extensions, 50 MB at most, not empty. The server decides the content type from the extension.
- **Names**: the server chooses the path `<folder>/<user id>/<random name>`. The original name is never part of it.
- **Storage**: a private Vercel Blob store, or `storage/` on the computer. Neither can be opened directly.
- **Direct uploads**: the browser gets a token for one path, type and size, for one hour. The store's own token stays on the server.
- **Opening a file**: `/api/files` checks access every time (`src/lib/file-access.ts`). Only an attachment made by the person who uploaded the file counts, so attaching somebody else's address gives no access.
- **Not covered**: no virus scan and no limit on the total a person uploads. Files from before this change are in `public/uploads/`, where anybody with the address can open them.

## Summary Table

| Area | Status |
|---|---|
| Password hashing | ✅ scrypt, salted, constant-time compare |
| Password leakage | ✅ fixed — never returned in any response |
| Server session | ❌ none exists |
| Server-side authorization | ❌ none exists (client-side only) |
| Input validation | 🟡 good coverage, not universal |
| SQL injection | ✅ not a practical risk (Prisma parameterization) |
| XSS | ✅ low risk (React escaping; one safe `dangerouslySetInnerHTML` in shadcn boilerplate) |
| CSRF | ⚪ not applicable today (no cookies) — must be added if/when sessions are introduced |
| Env/secrets | ✅ minimal surface, `.env` gitignored |
| File upload | ✅ allowlist, size cap, safe names, rate limit, access check on opening; ❌ no virus scan |

**Bottom line**: appropriate for a university final-year-project demonstration against trusted demo users. Not appropriate, as-is, for a deployment handling real student data or untrusted public users — the missing session/authorization layer (§1–§2, §4) is the prerequisite for that transition, not an optional hardening step.
