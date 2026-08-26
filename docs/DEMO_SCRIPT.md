# ProjectFlow — Presentation Demo Script

> A complete, timed walkthrough for demonstrating ProjectFlow live, using only features that are actually implemented and working (verified end-to-end per `worklog.md`'s pre-defense-final-review pass). Follow this script in order — it's specifically sequenced so that the student and supervisor halves connect (the weekly-report submission created in the Student section is the exact one approved in the Supervisor section), which is the single most impressive real thing this app does.

**Before you start**: run through `ENVIRONMENT_SETUP.md`, confirm `bun run dev` is up at `http://localhost:3000`, and have all three demo accounts' credentials handy (below). Total runtime: roughly 12–15 minutes at a comfortable pace.

> **Note**: this script predates the Proposal submission/approval workflow (added after the pre-defense-final-review pass this script was written against) — it still covers Student/Supervisor/Admin accurately, but does not yet walk through Proposals. See `FEATURE_MATRIX.md`/`PERMISSIONS.md` for what that covers in the meantime. (A fourth role, Coordinator, briefly existed for the final-stage proposal review and supervisor assignment but was removed as a project scope decision — those two actions are now Admin Panel tabs; see `worklog.md`'s `remove-coordinator-role` entry.)

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| Student | `student@rupp.edu.kh` | `student123` |
| Supervisor | `supervisor@rupp.edu.kh` | `supervisor123` |
| Admin | `admin@rupp.edu.kh` | `admin123` |

---

## 1. Login (~1 minute)

1. Open `http://localhost:3000` — point out the landing page briefly (RUPP branding, "Transforming Final Year Project Management").
2. Click **Sign in**.
3. Click the **Student** role card — note it pre-fills the demo student's credentials (a deliberate one-click demo convenience).
4. Submit — land on the Dashboard as **Sophea Chhay** (Student, IT Engineering).

*Talking point*: "Authentication checks the password against a securely hashed value in our database — we use scrypt hashing with a per-user random salt, not plaintext."

## 2. Student Workflow (~4 minutes)

1. **Dashboard**: point out the personalized greeting, the live weather widget (real API call to Open-Meteo), the activity feed, and the project progress widget — all real data from the database, not static mockups.
2. Click **Projects** in the sidebar → show the grid view (progress rings, status pills, team avatars) → switch to **Kanban** view and drag a card between columns (point out: this persists to the database immediately, not just a local UI state change).
3. Navigate to **My Projects** — show "Neural Compression for Edge Devices," the project this student is a real team member of.
4. Click **Submit weekly report**. *Talking point*: "This creates a real submission row in the database, addressed to this project's actual assigned supervisor — not a fake toast."
5. Confirm the success toast appears.
6. Briefly show **Calendar** (create a quick personal event to demonstrate the CRUD flow, then delete it) and **Messages** (open an existing conversation with the supervisor, sent from this same demo dataset).
7. Log out.

## 3. Supervisor Workflow (~4 minutes)

1. Log in as **Supervisor** (`supervisor@rupp.edu.kh` / `supervisor123`) — land as **Dr. Sarah Chen** (Supervisor, ITE).
2. **Dashboard**: point out this is role-aware — the widgets and quick actions differ from the student's (e.g. "Open review queue," "My students," "Schedule meeting" quick actions).
3. Click **Review Queue**. *Talking point*: "This is exactly the submission the student just created — it moved from the student's action to the supervisor's queue in real time, through a real API call, not a scripted demo."
4. Click **Approve** on that submission (or **Request changes**, to show both paths) — show it disappear from the pending list and the toast confirming approval.
5. Click **My Students** — show the roster of students this supervisor actually supervises (filtered by a real `supervisorId` relationship), each linked to their real projects.
6. Navigate to **Meetings** → **Schedule meeting** → fill in a title, date, time, location → submit → show it appear immediately in the Upcoming list.
7. Navigate to **Analytics** — show the activity heatmap, submission trend chart, project status distribution, and department breakdown (see §5 below for the more detailed analytics walkthrough — do a shorter version here if time is tight).
8. Log out.

## 4. Administrator Workflow (~3 minutes)

1. Log in as **Admin** (`admin@rupp.edu.kh` / `admin123`) — land as **RUPP Administrator**.
2. Navigate to **Admin Panel** ("Campus Administration"). Show:
   - The top-line stat cards (Total users, Faculties, Students, Faculty).
   - The **Registered Users** tab — the full cross-role user list (students, faculty, supervisors, admins) in one place.
   - The **Faculties** / **Content** / **System** tabs (note: these are read/display-oriented today — be prepared to say so plainly if asked whether they support full CRUD, per `FEATURE_MATRIX.md`).
3. Navigate to **Calendar** and demonstrate the **admin-only "Global" event toggle** — create a global event (e.g. "Semester Break") and note that this is visible to every user on the platform, unlike a personal event.
4. Briefly revisit **Faculties** (Departments) directory and a **Department detail** page to show the department-level project/student/news aggregation.

## 5. Analytics (~2 minutes, can be run under any role)

1. Navigate to **Analytics**.
2. Point out, in order: the four top stat cards (Total Commits, Pull Requests, Reviews, Active Days — labels are drawn from a generic contribution-tracking vocabulary but the underlying numbers are this platform's real activity/submission/review counts), the **activity heatmap** (a full year of real activity density), the **submission trend** area chart, the **project status distribution** donut, the **weekly activity** bar chart, the **department breakdown** horizontal bar chart, the **project lifecycle progress** bars, and the three ring-stat cards (Completion Rate, On-time Delivery, Review Turnaround).
3. *Honesty note if asked*: the weekly/monthly trend numbers blend real counts with a small baseline padding so early-stage demo data doesn't look empty — mention this proactively if the audience is technical and likely to probe the exact numbers, per `KNOWN_ISSUES.md`.
4. Resize the browser window narrower to show the charts responsively reflowing — a good, quick way to demonstrate the platform works on any device without a special "mobile mode."

## 6. Reports (Proposal Generation) (~1 minute)

1. Return to the **Dashboard** (any role).
2. Click the **Proposal** button in the header.
3. *Talking point*: "This isn't a static file — it's generated on demand, server-side, as a real `.docx` document with real chapter content." Wait a few seconds for the download to complete and briefly open the downloaded file to show its structure.

## 7. Logout (~30 seconds)

1. Open the user menu / sidebar account footer.
2. Click **Sign out**.
3. Confirm the app returns to the public landing page and that navigating back doesn't restore the authenticated session (there is no session to restore from — logging out fully clears the locally-held user state).

---

## Optional Extended Segments (if more time is available)

- **Follow / social graph**: from any Student directory profile, demonstrate Follow/Unfollow and the live-updating follower count.
- **News & comments**: open a news article, post a comment as the logged-in user, and point out the comment is attributed to the real logged-in account (this was a specific, deliberately fixed bug in this project's history — comments used to be hardcoded to a fake name).
- **Gallery**: open the photo gallery, use the lightbox to browse a category.
- **Project create/edit/delete full cycle**: create a new project from scratch with the full form (supervisor picker, department, tags, team members), edit it, then delete it with the confirmation dialog — good for demonstrating validation (try submitting the empty form first to show the inline errors) and destructive-action safety.

## If Something Doesn't Go As Expected

- A blocked/missing external image (Unsplash) or a "chat socket unavailable" console message are known, harmless environment artifacts (see `KNOWN_ISSUES.md`) — don't panic, the app is designed to degrade gracefully around both.
- If a demo account's password seems wrong, the database may be a stale copy from before the password-hashing migration — re-seed from a fresh database per `ENVIRONMENT_SETUP.md`.
- If asked a hard question about what's *not* implemented, the honest, prepared answer is in `KNOWN_ISSUES.md` — the project's docs are deliberately written to make disclosure easy rather than something to improvise under pressure.
