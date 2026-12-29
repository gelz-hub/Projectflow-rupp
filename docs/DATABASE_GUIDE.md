# ProjectFlow — Database Guide

> Describes the actual database as defined in `prisma/schema.prisma`. The database is **SQLite** (a single local file, `db/custom.db`), accessed through Prisma 6. There is no MySQL and no Firebase Authentication anywhere in this codebase — both are addressed explicitly in §6 and §7 below so this document doesn't silently imply infrastructure that doesn't exist.

## 1. Database Engine

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

- **Engine**: SQLite, file-based (`db/custom.db`, referenced via `DATABASE_URL=file:../db/custom.db`, a path relative to `prisma/schema.prisma`).
- **Workflow**: schema changes are applied with `bun run db:push` (`prisma db push`) — there is **no migrations folder** and no migration history, despite `db:migrate`/`db:reset` scripts existing in `package.json`. Treat the schema as the single source of truth, pushed directly.
- **Client**: Prisma Client, instantiated once as a singleton in `src/lib/db.ts` (standard Next.js global-singleton pattern to avoid exhausting connections during hot-reload in development). Query logging (`log: ['query']`) is enabled unconditionally, including in production — see `PROJECTFLOW_ROADMAP.md` Technical Debt #4.

## 2. Schema Design Philosophy

**Most references are not `@relation` fields.** The exceptions are `ProposalReview`, `ProposalTeammate`, `ProjectMember`, `ProjectDeadline`, `ProjectFile`, `ProjectScore` and `ScoreEntry`, which use real foreign keys. Every other cross-model reference (`departmentId`, `supervisorId`, `authorId`, `contentId`, `conversationId`, `projectId`, etc.) is a plain, unconstrained `String`/`String?` column — not a Prisma relation, and not a database-level foreign key. This is a deliberate simplicity tradeoff for a project at this scale, not an oversight to "fix" reflexively:

- Referential integrity (does this `supervisorId` actually point to a real user?) is enforced, where it's enforced at all, **in the API layer** by an explicit `findUnique` existence check before use — not by the database. See `API_GUIDE.md` for exactly which routes do this and which don't.
- One-to-many-shaped data that doesn't need relational querying is stored as a **JSON string in a single column** rather than a child table: `teamMembers`, `tags` (Project), `participants`, `agenda`, `attachments`, `actionItems` (Meeting), `participants` (Conversation), `skills`, `languages` (User), `gallery`, `tags` (Content). These are always read through the shared `parseJson<T>(value, fallback)` helper (`src/lib/utils.ts`) to safely handle malformed/empty data — never a bare `JSON.parse()`.
- `Project.teamMembers` is only a display copy of names and avatars. `ProjectMember` decides who is on a project; `src/lib/project-team.ts` writes both together.

## 3. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Project : "supervises (by supervisorId, unenforced)"
    User ||--o{ Submission : "submits (by studentId, unenforced)"
    User ||--o{ Follow : "follows/followed (by id, unenforced)"
    User ||--o{ Message : "sends (by senderId, unenforced)"
    User ||--o{ Notification : "acts as (by actorId, unenforced)"
    Department ||--o{ Project : "hosts (by departmentId, unenforced)"
    Department ||--o{ Content : "publishes (by departmentId, unenforced)"
    Content ||--o{ Comment : "receives (by contentId, unenforced)"
    Project ||--o{ CalendarEvent : "scoped by (by projectId, unenforced)"
    Conversation ||--o{ Message : "contains (by conversationId, unenforced)"
    Project ||--o{ Submission : "tracked in (by projectId, unenforced)"
    User ||--o{ Proposal : "authors (by studentId, unenforced)"
    Proposal ||--o{ ProposalReview : "reviewed via (by proposalId, ENFORCED @relation, cascade delete)"

    Project ||--o{ ProjectMember : "has (by projectId, ENFORCED, cascade delete)"
    User ||--o{ ProjectMember : "works on (by studentId, ENFORCED, cascade delete)"
    Project ||--o{ ProjectDeadline : "has (by projectId, ENFORCED, cascade delete)"
    Project ||--o{ ProjectFile : "has (by projectId, ENFORCED, cascade delete)"
    User ||--o{ ProjectFile : "adds (by addedById, ENFORCED, set null)"
    Proposal ||--o{ ProposalTeammate : "suggests (by proposalId, ENFORCED, cascade delete)"
    User ||--o{ ProposalTeammate : "is suggested in (by studentId, ENFORCED, cascade delete)"
    Project ||--o| ProjectScore : "is scored by (by projectId, ENFORCED, unique, cascade delete)"
    User ||--o{ ProjectScore : "gives (by scoredById, ENFORCED, set null)"
    ProjectScore ||--o{ ScoreEntry : "consists of (by scoreId, ENFORCED, cascade delete)"
    User ||--o{ ScoreEntry : "receives (by studentId, ENFORCED, null = whole team)"

    User {
        string id PK
        string email UK
        string name
        string avatar
        string role "STUDENT | FACULTY | SUPERVISOR | ADMIN"
        string password "scrypt hash, salt:hash format"
        string departmentId
        string supervisorId "student's assigned supervisor"
        string title
        string bio
        string coverImage
        string location
        string github
        string linkedin
        string portfolio
        string skills "JSON string"
        string languages "JSON string"
        datetime createdAt
        datetime updatedAt
    }
    Department {
        string id PK
        string name
        string slug UK
        string coverImage
        string description
        string mission
        string headId
        int studentCount
        int projectCount
        int publicationCount
        datetime createdAt
        datetime updatedAt
    }
    Content {
        string id PK
        string type "NEWS|ANNOUNCEMENT|EVENT|RESEARCH|SCHOLARSHIP|SEMINAR|WORKSHOP|ACADEMIC_CALENDAR|COMPETITION"
        string title
        string slug UK
        string excerpt
        string body
        string coverImage
        string gallery "JSON string"
        string category
        string tags "JSON string"
        string authorId
        string authorName
        string authorAvatar
        int readTime
        int likes
        int bookmarks
        datetime eventDate
        string eventLocation
        string status "default PUBLISHED"
        boolean featured
        string departmentId
        datetime createdAt
        datetime updatedAt
    }
    Project {
        string id PK
        string title
        string description
        string coverImage
        string status "IN_PROGRESS|UNDER_REVIEW|COMPLETED|OVERDUE"
        int progress "0-100"
        datetime deadline
        string supervisorId
        string supervisorName
        string supervisorAvatar
        string departmentId
        string teamMembers "JSON string"
        string tags "JSON string"
        boolean featured
        string teamType "SOLO|TEAM"
        string scoringMode "SHARED|INDIVIDUAL"
        json scoreParts "the supervisor's score parts, null = starting parts"
        datetime createdAt
        datetime updatedAt
    }
    ProjectMember {
        string id PK
        string projectId FK
        string studentId FK
        datetime createdAt
    }
    ProjectScore {
        string id PK
        string projectId FK "unique: one score sheet per project"
        string mode "SHARED|INDIVIDUAL"
        string message
        string scoredById FK
        string scoredByName
        datetime publishedAt "null = draft"
        datetime createdAt
        datetime updatedAt
    }
    ScoreEntry {
        string id PK
        string scoreId FK
        string studentId FK "null = whole team"
        string part
        string label "copied from Project.scoreParts"
        float maxPoints "copied from Project.scoreParts"
        float points
        string comment
        int position
    }
    GalleryImage {
        string id PK
        string title
        string url
        string thumbnail
        string category "CAMPUS|EVENTS|GRADUATION|LABORATORIES|HACKATHONS|CLASSROOMS|WORKSHOPS|RESEARCH_LABS"
        string description
        string author
        int width
        int height
        datetime createdAt
    }
    Notification {
        string id PK
        string recipientId "nullable: null = global broadcast, else scoped to one user"
        string actorId
        string actorName
        string actorAvatar
        string message
        string type "MENTION|ASSIGNMENT|COMMENT|APPROVAL|DEADLINE|SYSTEM"
        string priority "URGENT|IMPORTANT|NORMAL"
        boolean read
        boolean archived
        string link
        string imageUrl
        datetime createdAt
    }
    Activity {
        string id PK
        string actorId
        string actorName
        string actorAvatar
        string verb "SUBMITTED|UPLOADED|APPROVED|COMMENTED|REJECTED|SCHEDULED|COMPLETED"
        string objectName
        string objectLink
        string context
        string iconType
        datetime createdAt
    }
    Meeting {
        string id PK
        string title
        string description
        string coverImage
        datetime date
        int duration "minutes, default 60"
        string location
        string participants "JSON string"
        string agenda "JSON string"
        string notes
        string attachments "JSON string"
        string actionItems "JSON string"
        string status "default SCHEDULED"
        datetime createdAt
    }
    CalendarEvent {
        string id PK
        string title
        string description
        string type "SUPERVISOR_MEETING|PROJECT_DEADLINE|DEFENSE|SEMINAR|WORKSHOP|SUBMISSION_DEADLINE|UNIVERSITY_EVENT|ACADEMIC_HOLIDAY|PERSONAL"
        datetime start
        datetime end
        string location
        string color "default emerald"
        string ownerId "null = global"
        string visibility "PERSONAL|GLOBAL|PROJECT|FACULTY"
        string createdBy
        string facultyId
        string projectId
        boolean isCompleted
        string recurrence "NONE|DAILY|WEEKLY|MONTHLY"
        int reminder "minutes before"
        datetime createdAt
    }
    Comment {
        string id PK
        string contentId
        string authorName
        string authorAvatar
        string body
        string parentId "for replies"
        datetime createdAt
    }
    Testimonial {
        string id PK
        string quote
        string author
        string role
        string avatar
    }
    Conversation {
        string id PK
        string type "default DIRECT, or GROUP"
        string title "for group chats"
        string projectId
        string participants "JSON string of {id,name,avatar,role}[]"
        string lastMessage
        datetime lastMessageAt
        string lastSenderId
        datetime createdAt
        datetime updatedAt
    }
    Message {
        string id PK
        string conversationId
        string senderId
        string senderName
        string senderAvatar
        string body
        boolean read
        datetime createdAt
    }
    Follow {
        string id PK
        string followerId
        string followingId
        datetime createdAt
    }
    Submission {
        string id PK
        string type "WEEKLY_REPORT|PROJECT_PROPOSAL|DEFENSE_REQUEST|FINAL_REPORT"
        string title
        string studentId
        string studentName
        string studentAvatar
        string supervisorId
        string projectId
        string projectName
        string priority "URGENT|IMPORTANT|NORMAL"
        string status "PENDING|APPROVED|CHANGES_REQUESTED"
        string feedback
        datetime submittedAt
        datetime reviewedAt
        datetime createdAt
        datetime updatedAt
    }
    Proposal {
        string id PK
        string studentId
        string studentName
        string studentAvatar
        string title
        string abstract
        string projectId
        string departmentId
        string supervisorId
        string adminReviewerId "final-stage reviewer; folded in from removed Coordinator role"
        string fileUrl
        string fileName
        string stage "DRAFT|SUBMITTED|SUPERVISOR_REVIEW|ADMIN_REVIEW|APPROVED|REJECTED"
        datetime submittedAt
        datetime createdAt
        datetime updatedAt
    }
    ProposalReview {
        string id PK
        string proposalId FK "@relation to Proposal, onDelete Cascade"
        string stage "stage the proposal moved to"
        string action "SUBMIT|SUPERVISOR_APPROVE|SUPERVISOR_REJECT|ADMIN_APPROVE|ADMIN_REJECT"
        string reviewerId
        string reviewerName
        string comment
        datetime createdAt
    }
```

## 4. Prisma Models — Reference Table

20 models total, all with `id String @id @default(cuid())` primary keys (except none use auto-increment ints):

| Model | Purpose | Notable constraints |
|---|---|---|
| `User` | Students, faculty, supervisors, admins | `email` unique. `role` is `STUDENT \| FACULTY \| SUPERVISOR \| ADMIN` (a fourth role, Coordinator, existed briefly and was removed as a project scope decision — see `worklog.md`'s `remove-coordinator-role` entry). No session/token fields live on this model — sessions are stateless signed JWTs (`src/lib/session.ts`), not database-backed. |
| `Department` | RUPP's 8 faculties/institutes | `slug` unique — routes look up by `id` OR `slug` since seed data uses slug as the FK value elsewhere. |
| `Content` | News/announcements/events/research/etc. | `slug` unique. Powers both `news.tsx`/`news-detail.tsx` and the Events/Gallery-adjacent content types. |
| `Project` | Final-year projects | No unique constraints beyond `id`. `supervisorId` should reference a real `User` (API-enforced, not DB-enforced). `archived` (added this pass) soft-hides a project from the default `GET` list without deleting it. API-enforced duplicate-title prevention among non-archived projects. |
| `ProjectMember` | The students on a project (many-to-many between `Project` and `User`) | `@@unique([projectId, studentId])`; real foreign keys. |
| `ProjectScore` | The score sheet of a project (one-to-one) | `projectId` unique. `publishedAt` is null while it is a draft only the supervisor can see. |
| `ScoreEntry` | Points for one part of a score | `studentId` is null when the team shares the score. Label and maximum are copied in, so changing the parts never changes an old score. |
| `GalleryImage` | Photo gallery | Simple, no FK-shaped fields at all. |
| `Notification` | In-app notification feed | `recipientId` is used for per-user scoping — `null` = global broadcast, a real user id = personal (see `API_GUIDE.md`). |
| `Activity` | Activity feed entries (dashboard, analytics) | Append-only log shape; no update/delete route exists for it. |
| `Meeting` | Scheduled meetings | No `supervisorId`/attendee FK columns — attendees live inside the `participants` JSON blob. |
| `CalendarEvent` | Personal/faculty/global calendar entries | `visibility` drives the API's `OR` filter logic (see `API_GUIDE.md`). |
| `Comment` | Comments on `Content` (news articles) | `parentId` self-reference for one level of replies. **Not** used for Project comments — see Roadmap. |
| `Testimonial` | Landing-page testimonials | Read-only from the API's perspective — no POST/PUT/DELETE route exists for this model. |
| `Conversation` | Direct/group message threads | `participants` JSON drives all membership logic (no join table). |
| `Message` | Individual chat messages | Plain `conversationId` string link, no relation. |
| `Follow` | Social follow graph | `@@unique([followerId, followingId])` is one of two composite unique constraints; the other is on `ProjectMember`. |
| `Submission` | Weekly reports / defense requests / final reports (and a legacy, unused `PROJECT_PROPOSAL` type label) | The model the Review Queue workflow is built on; `supervisorId` here is what actually determines whose queue a submission appears in. Kept separate from `Proposal` below rather than overloaded, since the two have genuinely different shapes. |
| `Proposal` | Multi-stage project-proposal workflow | `stage` drives the `DRAFT → SUBMITTED/SUPERVISOR_REVIEW → ADMIN_REVIEW → APPROVED\|REJECTED` machine, enforced server-side (see `API_GUIDE.md`). `studentId`/`supervisorId`/`adminReviewerId`/`departmentId`/`projectId` are all plain unconstrained string FKs, same convention as the rest of the schema. (`adminReviewerId` was originally `coordinatorId`, filled by a dedicated Coordinator role's final-stage review; renamed when that role was removed — see `worklog.md`.) |
| `ProposalReview` | Audit trail for every `Proposal` stage transition (added this pass) | `@relation` to `Proposal` with `onDelete: Cascade`. One row per transition (`SUBMIT`, `SUPERVISOR_APPROVE`, etc.), so the timeline shown in the UI is a direct read of this table, not reconstructed from `Proposal`'s current state alone. |

## 5. CRUD / Relationship Matrix

Which routes create, read, update, or delete each model (✅ = implemented route exists; — = no route):

| Model | Create | Read | Update | Delete |
|---|---|---|---|---|
| User | ✅ `/api/users` (POST, ADMIN) | ✅ `/api/users`, `/api/users/[id]` | ✅ `/api/users/[id]/profile` (PUT); ✅ `/api/users/[id]` (PATCH, ADMIN) | ✅ `/api/users/[id]` (DELETE, ADMIN: sets `removedAt`, the row stays) |
| Department | — | ✅ `/api/departments`, `/api/departments/[id]` | — | — |
| Content | ✅ `/api/contents` (POST, ADMIN) | ✅ `/api/contents`, `/api/contents/[id]` | — | — |
| Project | ✅ `/api/projects` (POST) | ✅ `/api/projects`, `/api/projects/[id]` | ✅ `/api/projects/[id]` (PUT, incl. archive/unarchive) | ✅ `/api/projects/[id]` (DELETE) |
| GalleryImage | — | ✅ `/api/gallery` | — | — |
| Notification | — (never created dynamically; seed-only) | ✅ `/api/notifications` | ✅ `/api/notifications` (PATCH: READ/ARCHIVE/UNARCHIVE/READ_ALL) | ✅ `/api/notifications` (PATCH: DELETE/CLEAR_ALL) |
| Activity | — (seed-only) | ✅ `/api/activities` | — | — |
| Meeting | ✅ `/api/meetings` (POST) | ✅ `/api/meetings`, `/api/meetings/[id]` | ✅ `/api/meetings/[id]` (PUT — notes/actionItems/status only) | — |
| CalendarEvent | ✅ `/api/calendar` (POST) | ✅ `/api/calendar` | ✅ `/api/calendar` (PUT) | ✅ `/api/calendar` (DELETE) |
| Comment | ✅ `/api/comments` (POST, validated) | ✅ via `/api/contents/[id]` (joined) | — | — |
| Testimonial | — | ✅ `/api/testimonials` | — | — |
| Conversation | ✅ `/api/conversations` (POST, find-or-create) | ✅ `/api/conversations`, `/api/conversations/[id]` | — (implicitly updated via message send) | — |
| Message | ✅ `/api/messages` (POST) | ✅ via `/api/conversations/[id]` (joined) | — | — |
| Follow | ✅ `/api/follow/[targetId]` (POST, upsert) | ✅ `/api/follow/[targetId]` (GET, counts + status) | — | ✅ `/api/follow/[targetId]/unfollow` (POST → deleteMany) |
| Submission | ✅ `/api/submissions` (POST) | ✅ `/api/submissions` | ✅ `/api/submissions` (PATCH: APPROVE/REJECT, SUPERVISOR/ADMIN) | ✅ `/api/submissions` (PATCH: DELETE, same role check) |
| Proposal | ✅ `/api/proposals` (POST, STUDENT) | ✅ `/api/proposals`, `/api/proposals/[id]` | ✅ `/api/proposals/[id]` (PUT, owner+DRAFT); ✅ (PATCH, stage transitions, role+stage-checked) | ✅ `/api/proposals/[id]` (DELETE, owner+DRAFT) |
| ProposalReview | ✅ implicitly, one row per `PATCH /api/proposals/[id]` transition | ✅ via `GET /api/proposals/[id]` (joined) | — (append-only) | — |

**Read this table together with `API_GUIDE.md`** for exact validation/auth detail per endpoint.

## 6. MySQL

**Not used.** The datasource provider in `prisma/schema.prisma` is `sqlite`. If a future migration to MySQL/Postgres is ever undertaken, the changes required are: (1) change `provider` in the `datasource` block, (2) update `DATABASE_URL` to a real connection string, (3) re-run `prisma db push` (or switch to a proper `prisma migrate` workflow at that point, since a networked database makes migration history much more valuable than it is for a single local SQLite file), and (4) revisit the full-table-scan query patterns noted in `PROJECTFLOW_ROADMAP.md`, since they become much more costly against a networked database than a local file.

## 7. Firebase Authentication Integration

**Scaffolded, but not wired to anything.** The `firebase`/`firebase-admin` packages are installed and `src/lib/firebase.ts`/`src/lib/firebase-admin.ts` exist as initialization-only scaffolding (see `docs/ENVIRONMENT_SETUP.md`) — no route or view calls either file. Authentication is entirely custom and unrelated to Firebase: a `POST /api/auth/login` route that checks a scrypt-hashed password against the `User.password` column and issues a signed JWT session cookie via `src/lib/session.ts` (see `SYSTEM_ARCHITECTURE.md` §4 and `SECURITY.md` §1/§4 for the full flow). If Firebase Authentication is ever actually adopted in place of this custom session layer, this document should be updated to describe the real integration once it exists, not before.

## 8. Permissions (database-level)

There are **no database-level permissions or row-level security** of any kind — SQLite has no user/role/grant system comparable to a networked RDBMS, and Prisma Client connects with unrestricted access to every table. All access control that exists is enforced in application code:

- **Client-side**: `canAccess(role, view)` gates which views/nav items a logged-in user sees (`src/lib/store.ts`).
- **API-side**: inline, per-route existence/validation checks (e.g., verifying a `supervisorId` references a real user before using it) — but **no route checks whether the calling user is authorized to perform the specific action** (e.g., nothing stops any client from calling `PATCH /api/submissions` with `action: APPROVE` regardless of who's "logged in"). This is the same architectural gap documented in `SYSTEM_ARCHITECTURE.md` §5 and `PERMISSIONS.md` — repeated here because it's as much a database-access-control fact as an architecture one.

## 9. Future Improvements

- Introduce real Prisma `@relation` fields (at minimum for `Project.supervisorId → User`, `Submission.studentId/supervisorId → User`, `Comment.contentId → Content`) so referential integrity is enforced at the database level instead of purely by hand-written API existence checks.
- Add proper indexes for the columns most frequently filtered on (`Project.supervisorId`, `Submission.supervisorId`/`studentId`, `User.departmentId`) once data volume justifies it — SQLite's implicit primary-key index is currently the only index in use.
- Consider migrating JSON-string columns (`teamMembers`, `participants`, etc.) to real child tables if any feature ever needs to query *into* them relationally (e.g., "find all projects a given student is on" without loading and JSON-parsing every project row) — the current approach is what makes `users/[id]/route.ts`'s full-table-scan necessary.
- Migrate from SQLite to a networked database (Postgres/MySQL) before any real multi-instance or high-concurrency deployment, per §6.
