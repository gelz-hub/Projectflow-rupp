# ProjectFlow — Feature Matrix

> Every module/view in the app, cross-referenced against which roles can navigate to it (per `ROLE_VIEWS` in `src/lib/store.ts`) and its real implementation status. ✅ = fully implemented against real data. 🟡 = implemented but with a caveat (noted). ⛔ = not accessible to that role. Reminder: accessibility below is **client-side navigation only**; some routes now additionally enforce role checks server-side (marked "server-enforced" in the notes) — see `PERMISSIONS.md` for the exact, non-exhaustive list.

| Module (View) | Student | Supervisor | Admin | Implementation status |
|---|:---:|:---:|:---:|---|
| Landing / Features / Events / FAQ / Login | ✅ | ✅ | ✅ | Public, unauthenticated pages — accessible to everyone regardless of login state |
| Dashboard | ✅ | ✅ | ✅ | ✅ Full — widgets, weather, activity feed, proposal template download |
| News & Updates (list + detail) | ✅ | ✅ | ✅ | ✅ Full — real content, comments now validated |
| Gallery | ✅ | ✅ | ✅ | ✅ Full — real images, lightbox |
| Faculties (Departments, list + detail) | ✅ | ✅ | ✅ | ✅ Full — real data; no create/edit endpoint exists (read-only overall) |
| Students (directory + profile) | ✅ | ✅ | ✅ | ✅ Full — real data, follow/message wired |
| Projects (list/Kanban + detail) | ✅ | ✅ | ✅ | ✅ Full CRUD (create/edit/archive/delete), server-side search + pagination params, duplicate-title prevention |
| Analytics | ✅ | ✅ | ✅ | 🟡 Real aggregates, but weekly/monthly trend charts blend real counts with a synthetic baseline padding formula (not pure real data) |
| Calendar | ✅ | ✅ | ✅ | ✅ Full CRUD; "Global" event creation is UI-gated to admin only (client-side, not API-enforced) |
| Meetings (list + detail) | ✅ | ✅ | ✅ | ✅ Full — schedule, notes, action items |
| Notifications | ✅ | ✅ | ✅ | ✅ Full — scoped per-recipient (global broadcasts + personal notifications); bulk actions scoped to the requesting user |
| Proposals (list + detail) | ✅ | ✅ | ✅ | ✅ Full — multi-stage workflow (draft/edit/upload/submit/approve/reject), server-enforced role + stage checks, full audit timeline. The supervisor's decision is final; admins can view proposals and send reminders |
| My Projects | ✅ | ⛔ | ⛔ | ✅ Full — team-membership filtering, weekly-report submission correctly linked to the project's real supervisor |
| Review Queue | ⛔ | ✅ | ⛔ | ✅ Full — approve/request-changes, server-enforced (SUPERVISOR/ADMIN), verified end-to-end |
| My Students | ⛔ | ✅ | ⛔ | ✅ Full — roster filtered by `User.supervisorId` |
| Messages | ✅ | ✅ | ✅ | ✅ Full — text, voice notes, file attachments; optional real-time layer degrades gracefully to HTTP |
| Admin Panel | ⛔ | ⛔ | ✅ | ✅ Full — user list/stats are real and live; tabs for Users / Supervisors / Proposals / Faculties / Content / System. "Add user"/"Create content" dialogs and the Supervisors/Proposals tabs are all server-enforced ADMIN-only. System tab's platform-health metrics remain illustrative/hardcoded (no real monitoring backend) |
| Team and scoring (approval form + Project Detail → Score tab) | ✅ | ✅ | ✅ | ✅ Full — the project's supervisor chooses solo or team and gives scores; students read their own published score; admins read published scores |
| Project Detail → Discussion tab | ✅ | ✅ | ✅ | 🔴 Honest placeholder — no schema/endpoint exists; shows "coming in a future update" empty state by design, not a bug |
| Project Detail → Deadlines and Files tabs | ✅ | ✅ | ✅ (read only) | ✅ Full — the supervisor manages deadlines; students and the supervisor add files or links. Only people on the project can open them |
| Self profile edit (Edit Profile dialog) | ✅ (own profile only) | ✅ (own profile only) | ✅ (own profile only) | ✅ Works, but the underlying API has no ownership check (see `PERMISSIONS.md`) |
| Settings page | ✅ | ✅ | ✅ | ✅ Full — appearance (theme), notification preferences, password change (server-verified current-password check), a link out to the profile editor |
| Audit Logs | ⛔ | ⛔ | ✅ | 🔴 Honest placeholder — no audit-log schema/endpoint exists; Admin Portal nav item exists, page shows "coming in a future update" rather than fabricated log rows |

## Role scope note — Coordinator role removed

ProjectFlow previously had a fourth role, Coordinator, with its own portal for assigning supervisors and performing the final-stage proposal review. **That role was removed as a deliberate project scope decision** — only three roles (Student, Supervisor, Admin) are supported. Its two responsibilities were folded into Admin rather than dropped:
- **Assign supervisors** → now the Admin Panel's "Supervisors" tab (`PATCH /api/users/[id]`, server-enforced ADMIN-only).
- **Final-stage proposal review** → first moved to Admin, then removed on 2026-12-29. The supervisor's decision is final, and the Admin Panel's "Proposals" tab is view-only with a "Send reminder" button.

See `worklog.md`'s `remove-coordinator-role` entry for the full removal record.

## Portal presentation (User Portal vs. Admin Portal — no access/permission changes)

Student/Supervisor and Admin now see **different chrome** (sidebar, topbar, branding) around the same views above — a "User Portal" and an "Admin Portal" respectively, selected automatically by `page.tsx` based on role. This is purely presentational: every ✅/⛔ cell in the table above, every server-enforced check, and every `navigate(view, params)` call is identical regardless of which portal renders it. See `SYSTEM_ARCHITECTURE.md` §2/§18 for the component breakdown. Two Admin Portal nav items are worth noting since they don't map 1:1 to a distinct view: **Reports** links to the existing **Analytics** view (no new "Reports" page was built), and **Users**/**Supervisors**/**Departments** deep-link into specific tabs of the existing **Admin Panel** view via a `tab` navigation param.

## Notes on this matrix

- "Faculties/Students/Projects/Calendar/Meetings/Analytics/Notifications/Messages/News/Gallery/Proposals/Settings" are identical across all three roles in terms of *navigation access* (Proposals' available *actions* differ sharply by role and stage — see `PERMISSIONS.md`). The meaningful navigation differences between roles are the role-specific modules: My Projects (Student) vs. Review Queue + My Students (Supervisor) vs. Admin Panel (Admin only).
- The `FACULTY` database role is not a row in this matrix because it cannot log in at all (rejected at `/api/auth/login`) and therefore never reaches any view.
- For the exact list of API endpoints backing each ✅/🟡 module — including which are now server-enforced by role — see `API_GUIDE.md` and `PERMISSIONS.md`. For the honest reasoning behind every 🔴 item, see `PROJECTFLOW_CONTEXT.md`'s "Honest Coming-Soon Items" and `PROJECTFLOW_ROADMAP.md`'s "Modules In Progress" table.
