# ProjectFlow — Testing Guide

> **There is no automated test suite in this project** (zero unit/integration tests found — see `PROJECTFLOW_ROADMAP.md`). All verification to date has been manual and agent-driven: running the dev server, logging in as each demo account, and clicking through every flow, cross-checked against the real API and database. This guide documents **how to manually test every module**, using the same demo accounts and verification steps that have actually been used to validate this project. Treat it as the test plan until real automated tests exist.

## Demo Accounts

Seeded by `bun run db:seed` (chains the generic seed with `scripts/rupp-demo/seed-db.ts`) — these are the exact accounts the login screen's one-click demo buttons use, matching `README.md`:

| Role | Email | Password |
|---|---|---|
| Student | `ite24001@rupp.edu.kh` | `student24001` |
| Supervisor | `sok.dara@rupp.edu.kh` | `supervisor001` |
| Admin | `admin@projectflow.edu` | `admin123` |

## Prerequisites

```
bun install
bun run db:generate
bun run db:push
bun run db:seed               # populates demo data (generic + RUPP demo accounts) — only needed on a fresh/empty database
bun run dev                  # http://localhost:3000
```

See `ENVIRONMENT_SETUP.md` for full first-time setup if any of the above fails.

---

## 1. Authentication

- [ ] Visit `/` (landing page, unauthenticated) — confirm the "Sign in" (desktop) / "Start" (mobile) button is visible.
- [ ] Open the login form, select each of the three role cards (Student/Supervisor/Administrator) — confirm it pre-fills the matching demo email (this is intentional one-click demo UX, not a bug).
- [ ] Submit with a **wrong password** — confirm a clear inline error appears ("Invalid email or password"), no crash, no console error.
- [ ] Submit with a **correct** password for each of the 3 roles — confirm redirect to Dashboard and the correct role badge appears in the header.
- [ ] Log out — confirm redirect to the landing page and that the sidebar/nav for the authenticated app is no longer reachable.
- [ ] Refresh the page while logged in — confirm the session persists (the user object is restored from `localStorage` via Zustand's `persist` middleware) rather than bouncing back to login.

## 2. Dashboard

- [ ] Log in as each of the 3 roles — confirm the greeting shows the correct **first name** (not an honorific like "Dr." — this was a real, fixed bug).
- [ ] Confirm the Weather widget shows real data (or the labeled fallback if the upstream Open-Meteo API is unreachable — still renders, not broken).
- [ ] Confirm the Activity Feed, Upcoming Event, Deadline Countdown, Latest News, Recent Files, Today's Meetings, and Academic Calendar widgets all render with real (seeded) data.
- [ ] Click "Customize" — confirm widgets can be toggled/hidden and the preference persists across a reload.
- [ ] Click the "Proposal" button — confirm a `.docx` file downloads (this hits `GET /api/proposals/generate`, which runs a real child-process document generator; allow a few seconds).

## 3. Projects

- [ ] Navigate to Projects — confirm the grid loads real seeded projects with covers, progress rings, status pills, and team avatar stacks.
- [ ] Switch to Kanban view — confirm drag-and-drop between status columns works and persists (`PUT /api/projects/[id]` with the new status) — verify by refreshing the page after a drag.
- [ ] Click "New" — submit the form **empty** — confirm inline validation blocks submission (title/description/deadline/supervisor all required).
- [ ] Fill in a valid project (title ≥3 chars, description ≥10 chars, a deadline, a supervisor) and submit — confirm it appears immediately in the grid.
- [ ] Open the new project's detail page, click "Edit", change the title, save — confirm the change reflects immediately, no page reload.
- [ ] Click the "…" menu → "Delete project" — confirm a confirmation dialog appears (not an immediate delete) — confirm, and verify the project is gone and you're redirected to the Projects list.
- [ ] As the **demo student**, navigate to "My Projects" — confirm at least one project appears (project `p-0`, "Neural Compression for Edge Devices", seeded specifically with the demo student on its team) and click "Submit weekly report" — confirm a success toast.
- [ ] **Cross-check the submission landed correctly**: log in as the **demo supervisor**, open Review Queue, and confirm the new weekly report submission appears in the pending list (this is the single most important end-to-end check in this app — a prior bug silently broke this exact link).

## 4. Review Queue (Supervisor only)

- [ ] Log in as Supervisor, navigate to Review Queue — confirm the stat cards (Pending review / Urgent / Important / Submitted today) match the visible list.
- [ ] Click "Approve" on a submission — confirm it disappears from the pending list, the counts update, and a success toast names the student.
- [ ] Click "Request changes" on a submission — confirm the same (removed from pending, toast shown).
- [ ] Confirm Student and Admin roles **cannot** see this view in their sidebar (client-side gating — see `PERMISSIONS.md` for the caveat that the API itself doesn't enforce this).

## 5. Meetings

- [ ] Navigate to Meetings — confirm Upcoming/Past sections populate from real seeded data.
- [ ] Click "Schedule meeting", submit empty — confirm validation blocks it (title/date/location required).
- [ ] Fill in a valid meeting and submit — confirm it appears in the Upcoming list immediately, no page reload.
- [ ] Open a meeting's detail page — add/edit notes, save — confirm a success toast and that the notes persist across a reload.
- [ ] Toggle an action item's completion checkbox — confirm it persists across a reload.

## 6. Calendar

- [ ] Navigate to Calendar — confirm Month/Week/Day/Agenda view switching all work.
- [ ] Click "New event", fill in a title + date, submit — confirm the event appears on the correct day **without a full page reload** (this used to hard-reload via `window.location.reload()` — a fixed bug; if you see a full white-flash reload, that's a regression).
- [ ] Edit an existing personal event, save — confirm the change reflects immediately.
- [ ] Delete an event — confirm a confirmation and that it's removed from the grid.
- [ ] As **Admin only**, confirm the "Global" event creation toggle is visible; as Student/Supervisor, confirm it is not (client-side only — see `PERMISSIONS.md`).
- [ ] Confirm global (`visibility: GLOBAL`) events are visible to all three roles; a personal event created under one account should not appear when logged in as a different account.

## 7. Notifications

- [ ] Navigate to Notifications as any role — confirm the feed loads.
- [ ] **Known caveat to test for, not a regression**: the notification feed is global and unscoped — log in as two different roles and confirm they see the *same* notifications (this is documented, expected behavior today, not a bug to "fix" mid-test).
- [ ] Mark a notification read, archive one, and use "Clear all" — confirm each action works and updates the unread count.
- [ ] Filter by All/Unread/Mentions/System tabs — confirm the list actually filters.

## 8. Analytics

- [ ] Navigate to Analytics as any role — confirm all charts render: stat cards, activity heatmap, submission trend (line/area), project status donut, weekly activity bar chart, department bar chart, project lifecycle progress bars, and the three ring-stat cards (Completion Rate, On-time Delivery, Review Turnaround).
- [ ] Resize to mobile width — confirm every chart resizes to fit the viewport (Recharts `ResponsiveContainer` — verified working in the responsive audit).
- [ ] **Known caveat to test for, not a regression**: the weekly/monthly trend numbers are a real-data-plus-synthetic-baseline blend, not pure real counts — don't be alarmed if they don't precisely match a manual count from the Submissions table.

## 9. Profile

- [ ] Navigate to any student/faculty profile via Students directory or a project's team member — confirm real bio, skills, projects, supervisor, and follower/following counts load.
- [ ] Click Follow/Unfollow on someone else's profile — confirm the button state and follower count update immediately.
- [ ] Click Message — confirm it opens (or creates) a direct conversation with that user.
- [ ] On your **own** profile, click "Edit Profile" — change a field (bio, location, a social link) and save — confirm it persists across a reload.
- [ ] Confirm the "Edit Profile" button/dialog does **not** appear on another user's profile (client-side check only — see `PERMISSIONS.md`; the underlying API has no ownership check, so this is a UI-level guarantee, not a security one).

## 10. Documents

There is **no dedicated "Documents" module** in this app as a standalone nav item. The closest real, testable equivalents are:
- [ ] **Proposal download** (Dashboard → "Proposal" button) — see §2 above.
- [ ] **Project Detail → Files tab** — confirm it shows an honest "coming in a future update" empty state, **not** fake file data and **not** a working upload (there is no per-project file storage backing this tab — see `PROJECTFLOW_ROADMAP.md`). If you see fake-looking file rows or a working "upload" affordance here, that would be a regression back toward the mock-data pattern that was deliberately removed.
- [ ] **Chat file attachments** (Messages view) — attach a real file to a message, send it, confirm it uploads (`POST /api/upload`) and is retrievable/downloadable from the conversation.

## 11. Responsive Testing

Test at four widths: **Mobile (~390px), Tablet (~768px), Laptop (~1366px), Desktop (~1920px)** — either via browser DevTools device emulation or by resizing an actual window.

- [ ] No horizontal scrollbar appears at any width, on any of the views above.
- [ ] The sidebar collapses to a hamburger-triggered overlay below `md:` and is a persistent sticky column at `md:` and above.
- [ ] Calendar's 4-column layout (mini date-picker/legend/upcoming/main grid) collapses to a single stacked column below `lg:`.
- [ ] Modals (Create Project, Schedule Meeting, New Event) remain usable at mobile width — two-column field groups collapse to one column, action buttons remain reachable and not clipped.
- [ ] Admin Panel's user list and Analytics' charts both remain readable (text truncates with ellipsis rather than overflowing; charts resize rather than overflow).
- [ ] Every icon-only button remains clickable/tappable at mobile width (44px-ish touch target) and still has its `aria-label` (test with a screen reader or the browser's accessibility inspector if possible).

## General Cross-Module Checks (run for every module above)

- [ ] Open the browser console during the full click-through — zero uncaught JS errors. (Expect and ignore: `net::ERR_BLOCKED_BY_ORB` for external Unsplash images and `ERR_CONNECTION_REFUSED` for the optional chat socket if the mini-service isn't running — both are environment artifacts, not app bugs, per `worklog.md`.)
- [ ] Every destructive action (delete project, clear all notifications) requires a confirmation dialog.
- [ ] Every successful mutation shows a success toast; every failed one shows an error toast — never a mismatch between the two.
- [ ] `bunx tsc --noEmit` and `bun run lint` are both clean before considering any change tested.
