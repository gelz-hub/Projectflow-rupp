# ProjectFlow — API Guide

> Every route handler under `src/app/api/**/route.ts`, documented exactly as implemented. **Authentication note that applies to every single endpoint below**: there is no server-side session verification anywhere in this application. "Authentication: None" means literally that — the route does not check who is calling it. Where a route reads an `x-user-id` header or a `followerId`/`studentId`/etc. body field, that value is supplied and trusted as-is from the client with no cryptographic verification. See `SYSTEM_ARCHITECTURE.md` §4–5 for the full explanation. This is stated once here and not repeated in every row below purely for readability — assume it applies everywhere unless a row says otherwise (no row says otherwise).

## Response shape conventions

Most routes return `{ item: {...} }` (single) or `{ items: [...] }` (collection) on success. Two routes deviate and return the raw object directly: `POST /api/comments` and `POST /api/contents`. Errors are `{ error: "message" }` with a 4xx status.

---

## Root

### `GET /api/`
- **Purpose**: scaffold default health-check route.
- **Auth**: None. **Validation**: none (no input).
- **Request**: none.
- **Response**: `200 { message: "Hello, world!" }`.
- **Errors**: none.

---

## Activities

### `GET /api/activities`
- **Purpose**: fetch the activity feed (used by the Dashboard's Activity Feed widget and the Student Profile's Activity tab).
- **Auth**: None. **Validation**: none.
- **Request**: no params read.
- **Response**: `200 { items: Activity[] }` — last 50 rows, `createdAt desc`.
- **Errors**: none defined (no bad-input path exists).

---

## Analytics

### `GET /api/analytics`
- **Purpose**: powers the Analytics view's stat cards, heatmap, submission-trend charts, status/department distribution, and top-line metrics.
- **Auth**: None. **Validation**: none (no input params).
- **Request**: no params.
- **Response**: `200 { stats, metrics, heatmap, weekly, monthly, statusDist, deptDist }`.
  - `metrics` = real aggregated counts (`commits`, `reviews`, `submissions`, `pendingReviews`, `activeDays`, `totalDays: 60` hardcoded).
  - `heatmap` = 365 days of `{date, count}`, real activity counts plus a small weekday baseline so it isn't visually empty.
  - `weekly`/`monthly` = real counts **blended with an arbitrary synthetic baseline formula** ("so the chart isn't flat zero") — not pure real data; see `PROJECTFLOW_ROADMAP.md` Technical Debt #7.
  - `statusDist`/`deptDist` = real per-status/per-department counts.
- **Errors**: none defined.
- **Performance note**: runs `db.project.findMany()` and `db.department.findMany()` with no filter (full-table scan) — see `PROJECTFLOW_ROADMAP.md`.

---

## Auth

### `POST /api/auth/login`
- **Purpose**: the only login mechanism in the app. Now issues a real session.
- **Auth**: None (this *is* the auth endpoint).
- **Validation**: `email` and `password` both required (400 if either missing). Role must be one of `STUDENT | SUPERVISOR | ADMIN` (403 otherwise — this is how `FACULTY`-role users are blocked from logging in).
- **Request**: `{ email: string, password: string, rememberMe?: boolean }`.
- **Response**: `200 { user: { id, name, email, avatar, role, title, departmentId } }` (password never included). **Sets a signed httpOnly session cookie** (`rupp_session`, 1-day expiry, or 30 days if `rememberMe`).
- **Errors**: `400` missing fields; `401` invalid email/password (scrypt-verified via `src/lib/password.ts`); `403` role not permitted to log in.

### `POST /api/auth/logout`
- **Purpose**: clears the session cookie.
- **Auth**: None required (clearing an already-absent cookie is a harmless no-op).
- **Response**: `200 { ok: true }`.

### `POST /api/auth/forgot-password`
- **Purpose**: sends a one-time code to the person's connected Telegram (`src/lib/password-reset.ts`).
- **Request**: `{ email: string }`.
- **Response**: `200 { ok: true }`, the same whether or not the account exists, has Telegram, or already got too many codes.
- **Errors**: `400` missing email; `429` more than 10 requests a minute from one address; `503` no Telegram bot is set up.

### `POST /api/auth/reset-password`
- **Purpose**: sets a new password with that code, and ends all earlier sign-ins of the person.
- **Request**: `{ email: string, code: string, password: string }`.
- **Response**: `200 { ok: true }`. It does not sign the person in.
- **Errors**: `400 { error, field }` for a password that is too short or a code that is wrong, used or too old (one message for all code problems); `429` as above.

### `GET /api/auth/me`
- **Purpose**: re-hydrate the current user from the real session cookie — the client calls this on every app load to reconcile its persisted state against the server.
- **Auth**: reads and **verifies** the `rupp_session` cookie (`src/lib/session.ts`); no longer trusts any client-supplied header.
- **Response**: `200 { user: {...} }` (same shape as login) or `200 { user: null }` if the cookie is missing, invalid, expired, or no longer resolves to a real user.
- **Errors**: none — always 200, `user: null` stands in for "not authenticated."

> **`src/proxy.ts`** (Next.js 16's middleware-equivalent) runs on every `/api/*` request before it reaches any handler below: it verifies the session cookie, strips any client-supplied `x-user-id`/`x-user-role` headers, and re-attaches server-verified ones. Any mutating request (POST/PUT/PATCH/DELETE) to a route not under `/api/auth/` or `/api/seed` is rejected with `401 { error: 'Authentication required' }` if there is no valid session. Routes below marked **"server-enforced"** additionally check the verified role via `src/lib/auth-server.ts::requireRole()` and reject the wrong role with 403.

---

## Calendar

### `GET /api/calendar`
- **Purpose**: fetch calendar events for the CalendarView (month/week/day/agenda).
- **Auth**: None. `userId`/`facultyId` are client-supplied query params, not verified.
- **Validation**: none required — all params optional.
- **Request**: query `from`, `to` (ISO date range), `userId` (for PERSONAL visibility), `facultyId` (for FACULTY visibility).
- **Response**: `200 { items: CalendarEvent[] }` — always includes `visibility=GLOBAL` events, plus PERSONAL events owned by `userId` if given, plus FACULTY events for `facultyId` if given; date-range filtered if both `from`/`to` given.
- **Errors**: none defined.

### `POST /api/calendar`
- **Purpose**: create a calendar event (personal, faculty, or — from the UI — admin-only global).
- **Auth**: None (the UI restricts the "Global" option to admins client-side only; the API itself does not check role).
- **Validation**: `title`, `start`, `end` required (400 otherwise). No validation that `start`/`end` parse to valid dates (an invalid string silently becomes `Invalid Date`).
- **Request**: `{ title, description?, type?, start, end, location?, color?, ownerId?, visibility?, facultyId?, recurrence?, reminder?, createdBy? }`.
- **Response**: `201`-shaped success returns `200 { item: CalendarEvent }` (defaults: `type: PERSONAL`, `color: emerald`, `visibility: PERSONAL`).
- **Errors**: `400` missing title/start/end.

### `PUT /api/calendar`
- **Purpose**: edit an event (including toggling `isCompleted`).
- **Auth**: None — no check that the caller owns the event being edited.
- **Validation**: `id` required (400). Only whitelisted fields are applied if present in the body.
- **Request**: `{ id, title?, description?, type?, start?, end?, location?, color?, isCompleted?, recurrence?, reminder? }`.
- **Response**: `200 { item: CalendarEvent }`.
- **Errors**: `400` missing id. **No existence check** — an unknown `id` throws an unhandled Prisma error (uncaught 500), not a clean 404.

### `DELETE /api/calendar?id=<id>`
- **Purpose**: delete an event.
- **Auth**: None.
- **Validation**: `id` query param required (400).
- **Request**: query `id`.
- **Response**: `200 { ok: true }`.
- **Errors**: `400` missing id. **No existence check** — same caveat as PUT.

---

## Comments

### `POST /api/comments`
- **Purpose**: post a comment (or reply) on a news/content article — used by `NewsDetailView`.
- **Auth**: None. `authorName`/`authorAvatar` come from the client's current logged-in user, unverified.
- **Validation**: `contentId` required; `body` required and non-empty after trim (400 otherwise). Verifies the referenced `Content` row actually exists (**404** if not) — added specifically as a fix during the pre-defense-final-review pass. `authorName` defaults to `'Anonymous'` if blank.
- **Request**: `{ contentId, authorName?, authorAvatar?, body, parentId? }`.
- **Response**: `200 <Comment object>` — **note**: returned as the raw object, not wrapped in `{item: ...}` (an inconsistency vs. most other routes).
- **Errors**: `400` missing contentId/body; `404` content not found.

---

## Contents

### `GET /api/contents`
- **Purpose**: fetch news/announcements/events/research/etc. for the News view and content detail lookups.
- **Auth**: None.
- **Validation**: none required.
- **Request**: query `type?`, `featured?` ('true'), `limit?` (default 50). (No `departmentId` param — `Content` has no such column; use `category` instead if filtering by that is ever needed.)
- **Response**: `200 { items: Content[] }`, `createdAt desc`, capped at `limit`.
- **Errors**: none defined.

### `POST /api/contents` — server-enforced (ADMIN only)
- **Purpose**: create a content item — backs the Admin Panel's "Create content" dialog.
- **Validation**: requires non-empty `type, title, slug, excerpt, body, coverImage, authorName` (400 listing all required fields if any are missing). Checks `slug` uniqueness (**409** if already taken).
- **Request**: `{ type, title, slug, excerpt, body, coverImage, authorName, category?, featured?, ...other Content fields }` — note the handler spreads the entire request body into `data`, only overwriting the trimmed string fields explicitly listed, so extra/unlisted fields in the body (e.g. `featured`, `category`) are passed through as-is. There is no `departmentId` field on `Content` (it uses `category`, a free-text field, instead) — `GET /api/contents` no longer accepts a `departmentId` filter param for this reason.
- **Response**: `200 <Content object>` — raw object, not wrapped.
- **Errors**: `401` no session; `403` non-ADMIN session; `400` missing required field(s); `409` slug already in use.

### `GET /api/contents/[id]`
- **Purpose**: fetch a single content item plus its comments, for `NewsDetailView`.
- **Auth**: None.
- **Validation**: none beyond existence.
- **Request**: path `id`.
- **Response**: `200 { item: Content, comments: Comment[] }` (comments ordered `createdAt desc`).
- **Errors**: `404` if the content doesn't exist.

---

## Conversations

### `GET /api/conversations?userId=<id>`
- **Purpose**: list a user's conversations for `MessagesView`.
- **Auth**: reads `userId` query param, unverified — any client can request any user's conversation list.
- **Validation**: `userId` required, else returns an empty list (not an error).
- **Request**: query `userId`.
- **Response**: `200 { items: Conversation[] }` — **loads every conversation in the table** (full-table scan) and filters in JS for ones whose parsed `participants` JSON includes `userId`.
- **Errors**: none — missing `userId` yields `{ items: [] }`, not a 400.

### `POST /api/conversations`
- **Purpose**: start a new conversation, or find an existing DIRECT one between the same two users (find-or-create).
- **Auth**: None — no check that the caller is one of the participants.
- **Validation**: `participants` must be an array of length ≥ 2 (400 otherwise).
- **Request**: `{ participants: {id,name,avatar,role}[], type?: 'DIRECT'|'GROUP', title?, projectId? }`.
- **Response**: `200 { item: Conversation, existed: boolean }`. For a 2-person DIRECT request, scans all existing conversations first; if a matching one is found, returns it with `existed: true` instead of creating a duplicate.
- **Errors**: `400` fewer than 2 participants or not an array.
- **Performance note**: the find-existing check is also a full-table scan.

### `GET /api/conversations/[id]`
- **Purpose**: fetch a conversation's message history for the open chat thread.
- **Auth**: None — no check the caller is a participant.
- **Validation**: none beyond existence.
- **Request**: path `id`.
- **Response**: `200 { item: Conversation, messages: Message[] }` (`createdAt asc`).
- **Errors**: `404` if the conversation doesn't exist.

---

## Departments

### `GET /api/departments`
- **Purpose**: list all 8 faculties/institutes for the Departments directory.
- **Auth**: None. **Validation**: none.
- **Response**: `200 { items: Department[] }`, ordered by name.

### `GET /api/departments/[id]`
- **Purpose**: department detail page — faculty, students, projects, news for that department.
- **Auth**: None. **Validation**: none beyond existence.
- **Request**: path `id` — matched against **either** `Department.id` **or** `Department.slug` (dual lookup, since seed data uses slug as the FK value on related rows).
- **Response**: `200 { item, faculty, students, projects, news, head }` — `faculty` (all, password omitted), `students` (take 8, password omitted), `projects` (take 6, newest first), `news`/content (take 4, newest first), `head` resolved from `headId` or falls back to the first faculty member.
- **Errors**: `404` if no department matches by id or slug.

---

## Follow

### `GET /api/follow/[targetId]`
- **Purpose**: get follower/following counts and whether the current user follows this profile.
- **Auth**: `followerId` from `x-user-id` header or `?followerId=` query — unverified.
- **Validation**: none required (works with or without a follower id — `isFollowing` just comes back `false` if absent).
- **Request**: path `targetId`; optional header/query `followerId`.
- **Response**: `200 { followers: number, following: number, isFollowing: boolean }`.
- **Errors**: none defined.

### `POST /api/follow/[targetId]`
- **Purpose**: follow a user.
- **Auth**: `followerId` from body or `x-user-id` header — unverified.
- **Validation**: `followerId` required (400). Cannot follow yourself (400 if `followerId === targetId`).
- **Request**: path `targetId`; body `{ followerId }`.
- **Response**: `200 { isFollowing: true, followers: number }`. Uses an `upsert` on the composite unique key, so re-following an already-followed user is a harmless no-op (errors are swallowed in a try/catch).
- **Errors**: `400` missing followerId; `400` self-follow attempt.

### `POST /api/follow/[targetId]/unfollow`
- **Purpose**: unfollow a user.
- **Auth**: same as above.
- **Validation**: `followerId` required (400).
- **Request**: path `targetId`; body `{ followerId }`.
- **Response**: `200 { isFollowing: false, followers: number }` (`deleteMany` — a no-op if not currently following, not an error).
- **Errors**: `400` missing followerId.

---

## Gallery

### `GET /api/gallery`
- **Purpose**: fetch photo gallery images, optionally filtered by category.
- **Auth**: None. **Validation**: none.
- **Request**: query `category?`.
- **Response**: `200 { items: GalleryImage[] }`, `createdAt desc`.

---

## Meetings

### `GET /api/meetings`
- **Purpose**: list all meetings for `MeetingsView`.
- **Auth**: None. **Validation**: none.
- **Response**: `200 { items: Meeting[] }`, ordered `date asc`.

### `POST /api/meetings`
- **Purpose**: schedule a new meeting.
- **Auth**: None.
- **Validation**: `title`, `date`, `location` required (400 otherwise).
- **Request**: `{ title, description?, date, duration?, location, participants?, agenda?, coverImage? }`.
- **Response**: `200 { item: Meeting }` (`duration` defaults 60, `status: 'SCHEDULED'`, `notes/attachments/actionItems` start null).
- **Errors**: `400` missing title/date/location.

### `/api/meetings/requests` — server-enforced (STUDENT and SUPERVISOR)
- `GET`: your open requests, and for a student the `supervisors` they can ask. `GET /api/meetings` never returns requests.
- `POST` (student): `{ supervisorId, title, date, duration, location }`. One open request per supervisor (`409`).
- `PATCH /[id]`: `{ action: 'ACCEPT', date }` by the person who has to answer, where `date` is the time they saw; `{ action: 'PROPOSE', date, duration, location }`; `{ action: 'DECLINE', reason? }` by the supervisor. `409` if the request just changed.
- `DELETE /[id]` (student): take the request back.

### `GET /api/meetings/[id]`
- **Purpose**: meeting detail page.
- **Auth**: None. **Validation**: existence only.
- **Response**: `200 { item: Meeting }`.
- **Errors**: `404` not found.

### `PUT /api/meetings/[id]`
- **Purpose**: save meeting notes / toggle action items / update status.
- **Auth**: None.
- **Validation**: existence check (**404** if missing) before update — this route does have the existence-check pattern that `calendar`'s PUT lacks.
- **Request**: `{ notes?, actionItems?, status? }` — only whichever of these three are present (type-checked as strings) get applied.
- **Response**: `200 { item: Meeting }`.
- **Errors**: `404` meeting not found.

---

## Messages

### `POST /api/messages`
- **Purpose**: send a message in a conversation (text, or a `__audio:`-prefixed data URL for voice notes).
- **Auth**: None — `senderId`/`senderName` trusted from the client as-is.
- **Validation**: `conversationId`, `senderId`, `body` required (400 otherwise).
- **Request**: `{ conversationId, senderId, senderName, senderAvatar?, body }`.
- **Response**: `200 { item: Message }` (`createdAt` serialized to ISO string). Also updates the parent `Conversation`'s `lastMessage`/`lastMessageAt`/`lastSenderId`.
- **Errors**: `400` missing required field(s).

---

## Telegram

- `GET /api/telegram`: `{ ready, connected }` for the signed-in person. `POST { password }`: `{ url }`, a personal link that works once within 10 minutes; `400` when the password is wrong. `DELETE`: disconnect.
- `POST /api/telegram/webhook`: for Telegram only, checked with `TELEGRAM_WEBHOOK_SECRET`.
- `GET /api/cron/daily`: for Vercel only, checked with `CRON_SECRET`. Safe to run more than once.

## Notifications

### `GET /api/notifications`
- **Purpose**: fetch the notification feed, scoped per-recipient.
- **Auth**: **None server-verified** — scoping is driven by a client-supplied `userId` query param, not a verified session (see `KNOWN_ISSUES.md` item 1). Given `userId`, the response includes that user's personal notifications (`recipientId = userId`) plus all global broadcasts (`recipientId = null`); without `userId`, only global broadcasts are returned.
- **Validation**: none required (an absent `userId` degrades to global-only rather than erroring).
- **Request**: query `filter?` — one of `ALL | UNREAD | MENTIONS | SYSTEM | ARCHIVED` (default behavior hides archived unless `filter=ARCHIVED`); query `userId?` for recipient scoping.
- **Response**: `200 { items: Notification[], unreadCount: number }` (`unreadCount` is computed independent of the `filter` param — always "unread and not archived" within the same recipient scope, regardless of what's requested).
- **Errors**: none defined.

### `PATCH /api/notifications`
- **Purpose**: mark read, archive/unarchive, delete, or bulk-clear notifications.
- **Auth**: **None server-verified.** Bulk actions (`READ_ALL`/`CLEAR_ALL`) require a `userId` in the body and are scoped strictly to `recipientId = userId` — they can never touch a global broadcast or another user's personal notifications. Single-id actions (`READ`/`ARCHIVE`/`UNARCHIVE`/`DELETE`) are not scoped server-side; they rely on the id having come from the caller's own already-scoped fetched list.
- **Validation**: `id` + `action` required for single-item actions (400 otherwise); `userId` required for `READ_ALL`/`CLEAR_ALL` (400 otherwise); `action` must be one of `READ_ALL | CLEAR_ALL | READ | ARCHIVE | UNARCHIVE | DELETE` (400 on an unrecognized action).
- **Request**: `{ id?, action, userId? }` (`userId` required for the two bulk actions).
- **Response**: `200 { ok: true }` for `READ_ALL`/`CLEAR_ALL`; `200 { item: Notification }` for single-id actions.
- **Errors**: `400` invalid/missing action, missing id for single-item actions, or missing `userId` for bulk actions. **No existence check** on single-id actions — an unknown `id` throws unhandled.

---

## Projects

### `GET /api/projects`
- **Purpose**: list projects for the Projects grid/Kanban view, Featured Strip, and My Projects filtering.
- **Auth**: None.
- **Validation**: none required.
- **Request**: query `status?`, `featured?` ('true'), `q?` (title/description search), `archived?` ('true' to include only archived — default excludes archived projects), `mine?` ('true': the signed-in student's or supervisor's own projects, 401 without a session), `limit?` (default 50, max 100), `page?` (default 1).
- **Response**: `200 { items: Project[], total, page, limit, totalPages }`, `createdAt desc`. (Note: the current `projects.tsx` UI still filters/searches client-side over the full fetched list rather than using `q`/`page` — both exist server-side for future use and are exercised by tests/direct callers, but no UI currently sends them.)

### `POST /api/projects`
- **Purpose**: create a new project (`ProjectFormDialog`, create mode). A student's project is created by approving their proposal instead.
- **Auth**: SUPERVISOR or ADMIN (403 otherwise).
- **Validation**: `title`, `description`, `deadline`, `supervisorId` all required and non-empty (400 with a listing message). `deadline` must parse to a valid date (400 otherwise). `supervisorId` must reference a real `User` (400 "supervisor not found" if not) — server re-resolves `supervisorName`/`supervisorAvatar` from that user, never trusting client-supplied values for them. `departmentId`, if given, must reference a real `Department` (400 otherwise). `status` validated against the 4 allowed values (defaults to `IN_PROGRESS` if invalid/absent). `progress` clamped to 0–100. **A project with the exact same title as an existing non-archived project is rejected with 409.**
- **Request**: `{ title, description, coverImage?, deadline, supervisorId, departmentId?, tags?: string[], status?, progress?, featured? }`.
- **Response**: `201 { item: Project }`. If no `coverImage` given, one is deterministically derived from a hash of the title against a fixed pool of Unsplash photo IDs.
- **Errors**: `401` no session; `400` missing required field(s), invalid deadline, supervisor/department not found; `409` duplicate title.

### `GET /api/projects/[id]`
- **Purpose**: project detail page.
- **Auth**: None. **Validation**: existence only.
- **Response**: `200 { item: Project, members: {id,name,avatar}[] }`.
- **Errors**: `404` not found.

### `PUT /api/projects/[id]`
- **Purpose**: edit a project (`ProjectFormDialog`, edit mode), including archiving/unarchiving.
- **Auth**: ADMIN, or the project's own supervisor (403 otherwise).
- **Validation**: existence check (404). Any provided field is validated the same way as POST: `title`/`description` can't be empty strings if provided; renaming to a title that duplicates another non-archived project is rejected with 409; `status` must be valid if provided; `progress` must be 0–100 if provided; `deadline` must parse if provided; `supervisorId`/`departmentId` must reference real rows if provided (re-resolving name/avatar server-side for supervisor).
- **Request**: any subset of `{ status, progress, title, description, coverImage, deadline, supervisorId, departmentId, tags, featured, archived }`.
- **Response**: `200 { item: Project }`.
- **Errors**: `401` no session; `404` not found; `400` field-specific validation failures; `409` duplicate title.

### `PUT /api/projects/[id]/team` — server-enforced (the project's supervisor only)
- **Purpose**: choose solo or team, the students, and how a team is scored.
- **Request**: `{ teamType: 'SOLO'|'TEAM', memberIds: string[], scoringMode: 'SHARED'|'INDIVIDUAL' }`. Solo needs exactly one student, a team at least two. `scoringMode` is ignored for solo.
- **Response**: `200 { item: Project }`.
- **Errors**: `401` no session; `403` not this project's supervisor; `400` invalid team; `404` not found.

### `GET /api/projects/[id]/score`
- **Purpose**: read the score. The project's supervisor sees the sheet, including a draft. A student on the project sees their own score (or the shared one) after it is published, never a teammate's. An admin sees the published sheet. Everybody else gets 403.
- **Response**: `200 { project, members, canScore, parts, score }`. `score` is `null` when there is nothing this person may see.

### `PUT /api/projects/[id]/score` — server-enforced (the project's supervisor only)
- **Purpose**: save a draft or publish. The supervisor also sets the project's own score parts here. A new project starts with `STARTING_SCORE_PARTS` in `src/lib/scoring.ts`.
- **Request**: `{ mode: 'SHARED'|'INDIVIDUAL', message?, publish: boolean, parts?: { id, label, maxPoints }[], entries: { studentId: string|null, part, points: number|null, comment? }[] }`. `studentId` is `null` for a shared score. A draft may have gaps; publishing needs every part. `parts` has 1 to 12 items with different names; leave it out to keep the current ones. After publishing, new parts only take effect with a new complete published score.
- **Response**: `200 { ok: true, published }`. Publishing notifies every member.
- **Errors**: `401`; `403` not this project's supervisor; `400` points missing or out of range, or no students; `404`; `409` saving a draft over a published score.

### `GET /api/projects/[id]/deadlines`
- **Purpose**: the project's deadlines, nearest first. For its students, its supervisor and admins (403 otherwise). The final deadline is `Project.deadline` and is not in this list.
- **Response**: `200 { items: { id, title, dueAt, doneAt }[] }`. `GET /api/projects?mine=true` includes the same list for each project.

### `POST /api/projects/[id]/deadlines`, `PATCH` and `DELETE /api/projects/[id]/deadlines/[deadlineId]` — server-enforced (the project's supervisor only)
- **Request**: `{ title, due }` to add, any of `{ title, due, done }` to change. `due` is `YYYY-MM-DD`, today or later. Adding or moving a deadline notifies the students.
- **Errors**: `401`; `403` not this project's supervisor; `400` invalid title or day; `404`; `409` the project is finished, or has 50 deadlines.

### `GET /api/projects/[id]/files`
- **Purpose**: the project's files, for its students, its supervisor and admins (403 otherwise).
- **Response**: `200 { items, sent, canAdd }`. `items` were added to the project. `sent` are attachments of its approved proposal and its reports, and leaves out the reports of a student's teammates.

### `POST /api/projects/[id]/files`, `DELETE /api/projects/[id]/files/[fileId]` — server-enforced (the project's students and supervisor)
- **Request**: `{ name, url }`. `url` is a web link, or the address `POST /api/upload` returned.
- **Rules**: a student removes only files they added; the supervisor removes any. Removing takes the file off the list and keeps the stored upload.

### `DELETE /api/projects/[id]`
- **Purpose**: permanently delete a project (with a confirmation dialog in the UI). For a reversible alternative, use `PUT … { archived: true }` instead.
- **Auth**: requires a valid session (any role).
- **Validation**: existence check (404).
- **Response**: `200 { ok: true }`.
- **Errors**: `401` no session; `404` not found.

---

## Proposals

This section covers two genuinely distinct features that happen to share a name: the multi-stage **proposal workflow** below (`/api/proposals`, `/api/proposals/[id]`), and the standalone `.docx` **template downloader** (`/api/proposals/generate`) further down — the latter does not read or write any `Proposal` row.

### `GET /api/proposals`
- **Purpose**: list proposals, filtered by whichever role is asking.
- **Auth**: requires a valid session (any role — this route does not itself filter by role, callers pass the filter that matches their own workflow).
- **Request**: query `studentId?`, `supervisorId?`, `adminReviewerId?`, `departmentId?`, `stage?` (one of `DRAFT | SUPERVISOR_REVIEW | APPROVED | REJECTED`). Older rows stored as `ADMIN_REVIEW` are returned as `APPROVED`, and `SUBMITTED` as `SUPERVISOR_REVIEW`.
- **Response**: `200 { items: Proposal[] }`, each with `supervisorName`, ordered `updatedAt desc`.

### `POST /api/proposals` — server-enforced (STUDENT only)
- **Purpose**: create a new `DRAFT` proposal.
- **Validation**: `title`, `abstract`, `studentName` required (400 otherwise); `supervisorId`, if given, must reference a real user (400 otherwise).
- **Request**: `{ title, abstract, studentName, studentAvatar?, projectId?, departmentId?, supervisorId? }`. `studentId` is taken from the verified session, never the request body.
- **Response**: `201 { item: Proposal }`.
- **Errors**: `401` no session; `403` non-STUDENT session; `400` validation.

### `GET /api/proposals/[id]`
- **Purpose**: full detail + the complete, ordered `ProposalReview` timeline.
- **Response**: `200 { item: Proposal, project, teammates, reviews: ProposalReview[] }`. `project` is the project this proposal belongs to, or `null`. `teammates` are the students the author suggests, `{id,name,avatar}[]`.
- **Errors**: `404` not found.

### `PUT /api/proposals/[id]` — server-enforced (STUDENT, owner + DRAFT only)
- **Purpose**: edit a draft's title/abstract/supervisor/department, or attach a file (`fileUrl`/`fileName`, set after a separate `POST /api/upload` call).
- **Request**: any subset of `{ title, abstract, supervisorId, departmentId, fileUrl, fileName, teammateIds }`. `teammateIds` replaces the suggested teammates: at most 10 students.
- **Response**: `200 { item: Proposal }`.
- **Errors**: `401` no session; `403` not the owner; `400` not in `DRAFT` stage, or invalid `supervisorId`; `404` not found.

### `DELETE /api/proposals/[id]` — server-enforced (STUDENT, owner + DRAFT only)
- Same ownership/stage rules as `PUT`. **Response**: `200 { ok: true }`.

### `PATCH /api/proposals/[id]` — server-enforced (role + stage transition table)
- **Purpose**: every stage transition. `action` must be one of `SUBMIT | SUPERVISOR_APPROVE | SUPERVISOR_REJECT`; each maps to a required *current* stage and required role(s) — an action is rejected with 400 if the proposal isn't currently in the matching stage. `SUBMIT` additionally requires the caller to be the proposal's own student; `SUPERVISOR_*` actions require the caller to be the proposal's assigned `supervisorId`. The supervisor's decision is final: there is no admin step. Every successful transition writes the new stage **and** a `ProposalReview` audit row in a single `db.$transaction`, so the timeline can never desync from the current stage.
- **Request**: `{ action, comment?, team?, deadline? }`. `SUPERVISOR_APPROVE` needs `team` (same shape as `PUT /api/projects/[id]/team`, and it must include the proposal's author). It creates the project, with `deadline` (`YYYY-MM-DD`, in the future), or updates the team if the proposal already belongs to one of this supervisor's projects.
- **Response**: `200 { item: Proposal }`.
- **Errors**: `401` no session; `403` wrong role or not the assigned supervisor/owner; `400` invalid action or wrong current stage; `404` not found; `409` someone decided at the same moment.

### `POST /api/proposals/[id]/remind` — server-enforced (the owning STUDENT, or ADMIN)
- **Purpose**: notify the assigned supervisor that a proposal is waiting for their decision.
- **Response**: `200 { ok: true }`.
- **Errors**: `401` no session; `403` a supervisor; `400` not waiting, or no supervisor; `404` not found, or another student's proposal; `409` too early: a student waits 3 days after sending and after each reminder, an admin 24 hours after their last one.

### `GET /api/proposals/generate`
- **Purpose**: generate and download a 9-chapter `.docx` project proposal (Dashboard "Proposal" button). `dynamic = 'force-dynamic'`, `maxDuration = 60`.
- **Auth**: None.
- **Validation**: none (no input parameters).
- **Request**: none.
- **Response**: `200`, binary `.docx` stream with `Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document` and a `Content-Disposition: attachment` header.
- **Errors**: `500` if the child-process generation script fails or times out (45s), or if the output file is missing afterward — error message is included in the response.
- **Performance/security note**: spawns a synchronous child process on every request; no rate limiting, so rapid repeated clicks can pile up concurrent generation processes.

---

## Search

### `GET /api/search`
- **Purpose**: global search (command palette / navbar search box).
- **Auth**: None.
- **Validation**: empty/missing `q` returns `{ results: [] }` (not an error).
- **Request**: query `q`.
- **Response**: `200 { results: [{group, items: [{id,title,subtitle,view,params}]}] }` — 7 parallel lookups (students, projects, departments, faculty, news, events, research), each capped at 3–5 results, only non-empty groups included.
- **Errors**: none defined.

---

## Seed

### `POST /api/seed`
- **Purpose**: no-op placeholder. Does **not** actually seed the database.
- **Auth**: None.
- **Response**: `200 { ok: true, message: "Use scripts/seed.ts to seed the database." }`.
- **Real seeding** happens via `bun run scripts/seed.ts` directly, not through this route.

---

## Submissions

### `GET /api/submissions`
- **Purpose**: fetch submissions — used by the Review Queue (filtered by supervisor) and My Projects/profile views (filtered by student).
- **Auth**: None — `supervisorId`/`studentId` are trusted query params.
- **Validation**: none required (all filters optional).
- **Request**: query `supervisorId?`, `status?`, `studentId?`.
- **Response**: `200 { items: Submission[] }`, `submittedAt desc`.

### `POST /api/submissions`
- **Purpose**: create a submission (e.g. "Submit weekly report" from My Projects).
- **Auth**: None.
- **Validation**: `type`, `title`, `studentId`, `studentName` required (400 otherwise). **Important**: `supervisorId` is **not** validated to reference a real user (unlike `projects`) — if the caller passes a bad or missing `supervisorId`, the submission is created anyway and will simply never appear in any supervisor's Review Queue. The frontend (`my-projects.tsx`) is responsible for passing the project's real `supervisorId` — this was a real, fixed bug (see `worklog.md`'s pre-defense-final-review entry); the API itself still has no defense-in-depth check here.
- **Request**: `{ type, title, studentId, studentName, studentAvatar?, supervisorId?, projectId?, projectName?, priority? }`.
- **Response**: `200 { item: Submission }` (`status: 'PENDING'`, `priority` defaults `'NORMAL'`).
- **Errors**: `400` missing type/title/studentId/studentName.

### `PATCH /api/submissions` — server-enforced (SUPERVISOR or ADMIN only)
- **Purpose**: approve, request changes, or delete a submission (Review Queue actions).
- **Auth**: role-checked (any SUPERVISOR/ADMIN session can act, not yet scoped to *this submission's own* `supervisorId` — see `PERMISSIONS.md`).
- **Validation**: `id` and `action` required (400). `action` must be `APPROVE | REJECT | DELETE` (400 otherwise).
- **Request**: `{ id, action, feedback? }`.
- **Response**: `200 { item: Submission }` for APPROVE/REJECT (`APPROVE` → status `APPROVED` + `reviewedAt`; `REJECT` → status `CHANGES_REQUESTED` + `reviewedAt` + `feedback` — defaults to a canned message if none supplied); `200 { ok: true }` for DELETE.
- **Errors**: `401` no session; `403` non-SUPERVISOR/ADMIN session; `400` missing id/action or invalid action.

---

## Testimonials

### `GET /api/testimonials`
- **Purpose**: landing-page testimonials.
- **Auth**: None. **Validation**: none.
- **Response**: `200 { items: Testimonial[] }` (no explicit ordering).

---

## Upload

### `POST /api/upload/start`
- **Purpose**: ask where the browser should send a file. Screens call `uploadFile` in `src/lib/upload-file.ts`, which does all of this.
- **Auth**: signed in. 20 uploads per person per minute (`429`).
- **Request**: `{ name, size, kind }`. `kind` is `FILE` or `PHOTO` (a profile photo).
- **Response**: `{ direct: { path, token }, file }` with online storage. The token works for one hour, for that path, type and size only. `{ direct: null }` without online storage: use `POST /api/upload`.
- **Errors**: `400` type not allowed, empty, or over 50 MB; `503` on Vercel without `BLOB_READ_WRITE_TOKEN`.

### `POST /api/upload`
- **Purpose**: upload a file through the app. On Vercel this works up to 4.5 MB only.
- **Auth** and **errors**: as above.
- **Request**: `FormData` with `file`, and `kind` for a photo.
- **Response**: `{ file: { url, originalName, fileName, size, sizeLabel, mimeType, extension, isImage } }`.

### `GET /api/files/<folder>/<owner>/<name>`
- **Purpose**: open an uploaded file. This is the `url` above.
- **Auth**: the person who uploaded it, and the people who can read the proposal, sent report, project or chat it is attached to (`src/lib/file-access.ts`). Profile photos: everybody who is signed in.
- **Errors**: `401`, `403`, `404`, or `502` when the online storage does not answer.

### `GET /api/upload`
- **Purpose**: metadata/health endpoint (returns `maxSize`, `allowedExtensions`) — not a file listing.
- **Auth**: None.
- **Response**: `200` with upload-limit metadata.

---

## Users

### `GET /api/users`
- **Purpose**: list users — used for directories, supervisor/student pickers in `ProjectFormDialog`, Admin Panel.
- **Auth**: None.
- **Validation**: none required.
- **Request**: query `role?`, `departmentId?`, `supervisorId?`, `limit?` (default 50), `removed=true` (ADMIN only: the removed people, who are left out otherwise).
- **Response**: `200 { items: User[] }` (`password` field always omitted via Prisma `omit`), ordered by `name asc`.

### `GET /api/users/[id]`
- **Purpose**: full profile detail page (`StudentProfileView`).
- **Auth**: None. **Validation**: existence only (404).
- **Response**: `200 { item, projects, supervisor, followersCount, followingCount, submissionsCount }`. `projects` is computed by loading **every** project (full-table scan) and filtering in JS for `supervisorId === id` OR a `teamMembers` name match. `supervisor` is `{id,name,avatar,title}` resolved from `item.supervisorId` if set.
- **Errors**: `404` user not found.

### `POST /api/users` — server-enforced (ADMIN only)
- **Purpose**: create a new user — backs the Admin Panel's "Add user" dialog.
- **Validation**: `name`, `email`, `role` all required and non-empty (400 with a listing message); `role` must be one of `STUDENT | FACULTY | SUPERVISOR | ADMIN` (400 otherwise); email normalized to lowercase and checked for an existing user with the same email (409 if a duplicate); `departmentId`, if given, must reference a real `Department` (400 otherwise); `supervisorId`, if given, must reference a real `User` (400 otherwise).
- **Request**: `{ name, email, role, password?, departmentId?, supervisorId?, title? }` — `password`, if provided, is hashed with `hashPassword` before storage; if omitted, the created user has no password (no login access, matching the existing seed convention for non-login-capable users).
- **Response**: `201 { item: User }` (`password` omitted via Prisma `omit`).
- **Errors**: `401` no session; `403` non-ADMIN session; `400` missing/invalid field(s) or bad `departmentId`/`supervisorId`; `409` duplicate email.

### `PATCH /api/users/[id]` — server-enforced (ADMIN only)
- **Purpose**: edit an account ("Edit user"), or assign a student's supervisor (the "Supervisors" tab). Only the fields that are sent change.
- **Request**: any of `{ name, email, role, title, departmentId, password, supervisorId }`. `null` clears `title`, `departmentId` and `supervisorId`.
- **Response**: `200 { item: User }` (`password` omitted).
- **Errors**: `400` invalid field, nothing to change, a removed person, your own role or your own password; `404` unknown person; `409` email in use, or a role change for somebody who already has work in the old role.

### `DELETE /api/users/[id]` — server-enforced (ADMIN only)
- **Purpose**: remove a person. This sets `User.removedAt` and deletes nothing.
- **Request**: `{ giveTo?: string }`, the supervisor who takes over. Required when the person still has students, unfinished projects or open proposals.
- **Response**: `200 { ok: true }`, also when the person was already removed.
- **Errors**: `400` your own account; `404` unknown person; `409` a new supervisor is needed.

### `GET /api/users/[id]/work` — server-enforced (ADMIN only)
- **Response**: `200 { students, projects, proposals }`: what somebody must take over before this person is removed.

### `POST /api/users/[id]/restore` — server-enforced (ADMIN only)
- **Purpose**: undo a removal. Work that was given to another supervisor stays there.

### `PUT /api/users/[id]/profile`
- **Purpose**: edit a user's own profile (the one self-service edit dialog in the app) and/or change their password (Settings page).
- **Auth**: **None — no check that the caller is editing their own profile.** Any client can `PUT` any user id's profile fields.
- **Validation**: at least one whitelisted profile field, or a `newPassword`, must be present in the body (400 if neither). For a password change: `newPassword` must be at least 6 characters (400 otherwise); if the target user already has a password set, `currentPassword` must be supplied and verify against the stored hash via `verifyPassword` (401 "Current password is incorrect" otherwise, 404 if the user doesn't exist). Generic try/catch around the update; **500** on any other Prisma failure (e.g. a malformed id) rather than a specific error code.
- **Request**: any subset of `{ name, avatar, title, bio, coverImage, location, github, linkedin, portfolio, skills, languages }`, plus optionally `{ currentPassword?, newPassword? }` for a password change.
- **Response**: `200 { item: User }` (updated row, `password` always omitted via Prisma `omit`).
- **Errors**: `400` no whitelisted fields/newPassword present, or `newPassword` too short; `401` wrong `currentPassword`; `404` user not found (password-change path only); `500` generic failure.

---

## Weather

### `GET /api/weather`
- **Purpose**: Dashboard weather widget.
- **Auth**: None. **Validation**: none — no input params (location is hardcoded to Phnom Penh).
- **Response**: `200` with `{ city, temperature, feelsLike, humidity, windSpeed, condition, icon, high, low, updatedAt }` (or the same shape with `fallback: true` if the upstream Open-Meteo fetch fails — always 200 either way, cached 600s via Next's `revalidate`).
- **Errors**: none surfaced to the client — upstream failures are swallowed and replaced with a hardcoded fallback payload.
