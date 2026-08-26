# ProjectFlow — UML Diagrams

> A complete UML diagram set for ProjectFlow, rendered in Mermaid. Every diagram is drawn from the **actual implementation** — real API routes (`API_GUIDE.md`), the real Prisma schema (`DATABASE_GUIDE.md`), the real role/permission logic (`PERMISSIONS.md`, `src/lib/store.ts`), and the real deployment model (`DEPLOYMENT.md`, `SYSTEM_ARCHITECTURE.md`) — not a design-phase sketch that predates the code. Where a diagram overlaps with one already in `SYSTEM_ARCHITECTURE.md` or `DATABASE_GUIDE.md` (Component, Deployment, ER, some Sequence flows), it is intentionally reproduced here so this document stands alone as a complete "System Design" chapter; the source of truth for the underlying facts remains those documents, and this file will be updated alongside them if the system changes (per `PROJECTFLOW_RULES.md` §15).
>
> Mermaid has no native "use case diagram" or "data flow diagram" notation, so both are drawn as annotated flowcharts using the closest idiomatic Mermaid constructs (actors as nodes, use cases as rounded nodes, associations as edges for the Use Case Diagram; processes/data stores/external entities per standard DFD (Gane–Sarson-style) conventions within a flowchart for the DFD) — this is the standard workaround when producing UML-style diagrams in Mermaid and is noted explicitly so it isn't mistaken for a tooling limitation being hidden.

---

## 1. Use Case Diagram

Actors and use cases reflect real, role-gated navigation (`ROLE_VIEWS` in `src/lib/store.ts`) plus the **explicit caveat, repeated throughout `docs/`, that this gating is client-side only** — every use case below is reachable through the UI only by the actor shown, but the underlying API does not independently enforce it (see `PERMISSIONS.md`).

```mermaid
flowchart LR
    Student(["🧑‍🎓 Student"])
    Supervisor(["👨‍🏫 Supervisor"])
    Admin(["🛡️ Administrator"])
    Guest(["🌐 Guest (unauthenticated)"])

    subgraph Public["Public"]
        UC0["View landing / features / events / FAQ"]
        UC1["Log in"]
    end

    subgraph Shared["Shared by all authenticated roles"]
        UC2["View dashboard"]
        UC3["Browse news & gallery"]
        UC4["Browse departments & students directory"]
        UC5["View / create / edit / delete projects"]
        UC6["View analytics"]
        UC7["Manage personal calendar events"]
        UC8["Schedule & manage meetings"]
        UC9["Manage notifications"]
        UC10["Send / receive messages"]
        UC11["Follow / unfollow users"]
        UC12["Comment on news articles"]
        UC13["Edit own profile"]
        UC14["Global search"]
        UC15["Download generated proposal document"]
        UC16["Log out"]
    end

    subgraph StudentOnly["Student-only"]
        UC17["View My Projects"]
        UC18["Submit weekly report"]
    end

    subgraph SupervisorOnly["Supervisor-only"]
        UC19["View Review Queue"]
        UC20["Approve / request changes on a submission"]
        UC21["View My Students roster"]
    end

    subgraph AdminOnly["Administrator-only"]
        UC22["View Admin Panel (users/faculties/content/system)"]
        UC23["Create global calendar event"]
    end

    Guest --> UC0
    Guest --> UC1

    Student --> UC2 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10 & UC11 & UC12 & UC13 & UC14 & UC15 & UC16
    Supervisor --> UC2 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10 & UC11 & UC12 & UC13 & UC14 & UC15 & UC16
    Admin --> UC2 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10 & UC11 & UC12 & UC13 & UC14 & UC15 & UC16

    Student --> UC17 --> UC18
    Supervisor --> UC19 --> UC20
    Supervisor --> UC21
    Admin --> UC22
    Admin --> UC23

    UC18 -.->|"«include» resolves project's real supervisorId"| UC5
    UC20 -.->|"«extend» notifies student of outcome (currently: no real notification is created — see KNOWN_ISSUES.md)"| UC19
```

---

## 2. Activity Diagram

The single most important workflow in the system — submit → review — verified end-to-end in `worklog.md`'s pre-defense-final-review pass.

```mermaid
flowchart TD
    Start([Student opens My Projects]) --> A1[View list of projects<br/>where student is a team member]
    A1 --> A2{Any project?}
    A2 -->|No| A3[Show empty state]
    A2 -->|Yes| A4[Click 'Submit weekly report' on a project]
    A4 --> A5[Client builds submission payload:<br/>type, title, studentId, studentName,<br/>project's real supervisorId, projectId]
    A5 --> A6["POST /api/submissions"]
    A6 --> A7{Required fields present?<br/>type, title, studentId, studentName}
    A7 -->|No| A8[Return 400 — show error toast]
    A7 -->|Yes| A9[Create Submission row, status = PENDING]
    A9 --> A10[Return 200 — show success toast]
    A10 --> End1([Submission now visible in<br/>the assigned supervisor's Review Queue])

    End1 --> B1[Supervisor opens Review Queue]
    B1 --> B2["GET /api/submissions?supervisorId=...&status=PENDING"]
    B2 --> B3[Display pending submissions list]
    B3 --> B4{Supervisor decision}
    B4 -->|Approve| B5["PATCH /api/submissions { action: APPROVE }"]
    B4 -->|Request changes| B6["PATCH /api/submissions { action: REJECT, feedback? }"]
    B5 --> B7[status → APPROVED, reviewedAt set]
    B6 --> B8[status → CHANGES_REQUESTED, reviewedAt set,<br/>feedback set or defaulted]
    B7 --> B9[Removed from pending list, toast shown]
    B8 --> B9
    B9 --> End2([Workflow complete])
```

---

## 3. Sequence Diagrams

### 3.1 Login

*(Reproduced from `SYSTEM_ARCHITECTURE.md` §4 — the canonical version, kept in sync with this one.)*

```mermaid
sequenceDiagram
    participant U as User (browser)
    participant L as LoginView (login.tsx)
    participant API as POST /api/auth/login
    participant DB as SQLite (User table)
    participant S as Zustand store (localStorage)

    U->>L: Enter email + password, submit
    L->>API: POST { email, password }
    API->>DB: findUnique({ email })
    DB-->>API: User row (incl. password hash)
    API->>API: verifyPassword(plain, stored) — scrypt + timingSafeEqual
    alt invalid credentials
        API-->>L: 401 { error }
        L-->>U: Show inline error
    else role not in [STUDENT, SUPERVISOR, ADMIN]
        API-->>L: 403 { error }
    else success
        API-->>L: 200 { user: {id,name,email,avatar,role,title,departmentId} }
        L->>S: login(user) — stores user object, sets view='dashboard'
        S->>S: persist middleware writes user to localStorage
    end
```

### 3.2 Submit Weekly Report → Supervisor Review (the core cross-role workflow)

```mermaid
sequenceDiagram
    participant St as Student (browser)
    participant MP as MyProjectsView
    participant SubAPI as /api/submissions
    participant DB as SQLite (Submission table)
    participant Su as Supervisor (browser)
    participant RQ as ReviewQueueView

    St->>MP: Click "Submit weekly report"
    MP->>SubAPI: POST { type: WEEKLY_REPORT, studentId, studentName,<br/>supervisorId: project.supervisorId, projectId, projectName }
    SubAPI->>SubAPI: Validate type/title/studentId/studentName present
    SubAPI->>DB: create(Submission, status: PENDING)
    DB-->>SubAPI: created row
    SubAPI-->>MP: 200 { item }
    MP-->>St: toast.success("Weekly report submitted!")

    Note over Su,RQ: Independently, at any later time
    Su->>RQ: Open Review Queue
    RQ->>SubAPI: GET ?supervisorId=<su.id>&status=PENDING
    SubAPI->>DB: findMany(where: {supervisorId, status})
    DB-->>SubAPI: [ ...pending submissions, including the new one ]
    SubAPI-->>RQ: 200 { items }
    RQ-->>Su: Render pending list
    Su->>RQ: Click "Approve"
    RQ->>SubAPI: PATCH { id, action: APPROVE }
    SubAPI->>DB: update(status: APPROVED, reviewedAt: now)
    DB-->>SubAPI: updated row
    SubAPI-->>RQ: 200 { item }
    RQ-->>Su: Remove from list, toast.success
```

### 3.3 File Upload (Chat Attachment)

*(Reproduced from `SYSTEM_ARCHITECTURE.md` §7.)*

```mermaid
sequenceDiagram
    participant U as User (Messages view)
    participant C as onFileSelected handler
    participant API as POST /api/upload
    participant FS as public/uploads/

    U->>C: Selects a file
    C->>C: Check extension against 22-item allowlist
    C->>C: Check size <= 50MB
    alt invalid
        C-->>U: toast.error (type or size)
    else valid
        C->>API: XMLHttpRequest POST multipart/form-data
        API->>API: Re-validate content-type, extension, size, non-zero
        API->>API: Generate filename = randomUUID() + original extension
        API->>FS: writeFile(uploads/<uuid>.<ext>)
        FS-->>API: written
        API-->>C: 200 { file: {url, originalName, fileName, size, ...} }
        C-->>U: Preview attached, ready to send with the message
    end
```

---

## 4. Class Diagram

Modeled directly from `prisma/schema.prisma` (15 models, presented as classes) plus the two key TypeScript-level types that govern access (`AuthUser`, `Role`). **Note, per `DATABASE_GUIDE.md` §2**: the schema declares no Prisma `@relation` fields — every association shown below (dashed lines) is a *logical* relationship enforced only by application code (an id column matched by a hand-written existence check in the relevant API route), not a database-level foreign key. This is drawn explicitly as a UML association rather than a composition/aggregation for that reason.

```mermaid
classDiagram
    class User {
        +String id
        +String email
        +String name
        +String? avatar
        +String role
        +String? password
        +String? departmentId
        +String? supervisorId
        +String? title
        +String? bio
        +String? skills
        +String? languages
        +DateTime createdAt
    }
    class Department {
        +String id
        +String name
        +String slug
        +String description
        +String? headId
        +Int studentCount
        +Int projectCount
        +Int publicationCount
    }
    class Project {
        +String id
        +String title
        +String description
        +String status
        +Int progress
        +DateTime deadline
        +String? supervisorId
        +String supervisorName
        +String? departmentId
        +String? teamMembers
        +String? tags
        +Boolean featured
    }
    class Submission {
        +String id
        +String type
        +String title
        +String studentId
        +String studentName
        +String? supervisorId
        +String? projectId
        +String priority
        +String status
        +String? feedback
        +DateTime submittedAt
        +DateTime? reviewedAt
    }
    class Meeting {
        +String id
        +String title
        +DateTime date
        +Int duration
        +String location
        +String? participants
        +String? agenda
        +String? notes
        +String? actionItems
        +String status
    }
    class CalendarEvent {
        +String id
        +String title
        +String type
        +DateTime start
        +DateTime end
        +String? ownerId
        +String visibility
        +Boolean isCompleted
        +String? recurrence
    }
    class Content {
        +String id
        +String type
        +String title
        +String slug
        +String excerpt
        +String body
        +String? authorId
        +String authorName
        +Boolean featured
        +String status
    }
    class Comment {
        +String id
        +String contentId
        +String authorName
        +String body
        +String? parentId
    }
    class Conversation {
        +String id
        +String type
        +String? title
        +String participants
        +String? lastMessage
        +DateTime? lastMessageAt
    }
    class Message {
        +String id
        +String conversationId
        +String senderId
        +String senderName
        +String body
        +Boolean read
    }
    class Notification {
        +String id
        +String? recipientId
        +String? actorId
        +String actorName
        +String message
        +String type
        +String priority
        +Boolean read
        +Boolean archived
    }
    class Follow {
        +String id
        +String followerId
        +String followingId
    }
    class GalleryImage {
        +String id
        +String title
        +String url
        +String category
    }
    class Activity {
        +String id
        +String? actorId
        +String actorName
        +String verb
        +String objectName
    }
    class Testimonial {
        +String id
        +String quote
        +String author
        +String role
    }
    class AuthUser {
        <<TypeScript type — client only>>
        +String id
        +String name
        +String email
        +String avatar
        +Role role
        +String title
        +String departmentId
    }
    class Role {
        <<enumeration — client only>>
        STUDENT
        SUPERVISOR
        ADMIN
    }

    User "1" ..> "0..*" Project : supervises (supervisorId)
    User "1" ..> "0..*" Submission : submits (studentId)
    User "1" ..> "0..*" Submission : reviews (supervisorId)
    User "1" ..> "0..1" User : supervised by (supervisorId)
    User "1" ..> "0..*" Follow : follower/following
    User "1" ..> "0..*" Message : sends (senderId)
    User "1" ..> "0..*" Comment : authors (by name, not id)
    Department "1" ..> "0..*" Project : hosts (departmentId)
    Department "1" ..> "0..*" Content : publishes (departmentId)
    Content "1" ..> "0..*" Comment : receives (contentId)
    Conversation "1" ..> "0..*" Message : contains (conversationId)
    Project "1" ..> "0..*" Submission : tracked in (projectId)
    User ..|> AuthUser : shaped as, client-side
    AuthUser --> Role
```

---

## 5. Entity-Relationship Diagram

*(This is the canonical version — reproduced verbatim from `DATABASE_GUIDE.md` §3, which remains the source of truth if the schema changes. See that document for the full field-by-field reference table alongside it.)*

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

    User {
        string id PK
        string email UK
        string name
        string role "STUDENT | FACULTY | SUPERVISOR | ADMIN"
        string password "scrypt hash, salt:hash format"
        string departmentId
        string supervisorId "student's assigned supervisor"
    }
    Department {
        string id PK
        string name
        string slug UK
        int studentCount
        int projectCount
        int publicationCount
    }
    Content {
        string id PK
        string type "NEWS|ANNOUNCEMENT|EVENT|RESEARCH|SCHOLARSHIP|SEMINAR|WORKSHOP|ACADEMIC_CALENDAR|COMPETITION"
        string title
        string slug UK
        string authorName
        boolean featured
        string departmentId
    }
    Project {
        string id PK
        string title
        string status "IN_PROGRESS|UNDER_REVIEW|COMPLETED|OVERDUE"
        int progress "0-100"
        datetime deadline
        string supervisorId
        string supervisorName
        string departmentId
        string teamMembers "JSON string"
        boolean featured
    }
    GalleryImage {
        string id PK
        string title
        string url
        string category
    }
    Notification {
        string id PK
        string recipientId "declared but never read/written anywhere"
        string actorId
        string type "MENTION|ASSIGNMENT|COMMENT|APPROVAL|DEADLINE|SYSTEM"
        boolean read
        boolean archived
    }
    Activity {
        string id PK
        string actorId
        string verb "SUBMITTED|UPLOADED|APPROVED|COMMENTED|REJECTED|SCHEDULED|COMPLETED"
        string objectName
    }
    Meeting {
        string id PK
        string title
        datetime date
        int duration "minutes, default 60"
        string location
        string participants "JSON string"
        string status "default SCHEDULED"
    }
    CalendarEvent {
        string id PK
        string title
        string type "SUPERVISOR_MEETING|PROJECT_DEADLINE|DEFENSE|SEMINAR|WORKSHOP|SUBMISSION_DEADLINE|UNIVERSITY_EVENT|ACADEMIC_HOLIDAY|PERSONAL"
        datetime start
        datetime end
        string ownerId "null = global"
        string visibility "PERSONAL|GLOBAL|PROJECT|FACULTY"
        boolean isCompleted
    }
    Comment {
        string id PK
        string contentId
        string authorName
        string body
        string parentId "for replies"
    }
    Conversation {
        string id PK
        string type "default DIRECT, or GROUP"
        string participants "JSON string of {id,name,avatar,role}[]"
        string lastMessage
    }
    Message {
        string id PK
        string conversationId
        string senderId
        string body
        boolean read
    }
    Follow {
        string id PK
        string followerId
        string followingId
    }
    Submission {
        string id PK
        string type "WEEKLY_REPORT|PROJECT_PROPOSAL|DEFENSE_REQUEST|FINAL_REPORT"
        string studentId
        string supervisorId
        string projectId
        string status "PENDING|APPROVED|CHANGES_REQUESTED"
        datetime submittedAt
        datetime reviewedAt
    }
    Testimonial {
        string id PK
        string quote
        string author
    }
```

---

## 6. Data Flow Diagram (DFD)

### 6.1 Level 0 — Context Diagram

```mermaid
flowchart LR
    Student(("Student"))
    Supervisor(("Supervisor"))
    Admin(("Administrator"))
    Weather["Open-Meteo API<br/>(external)"]
    Images["Unsplash / Dicebear<br/>(external, images only)"]

    System["0<br/>ProjectFlow System"]

    Student <-->|login, project data,<br/>submissions, messages| System
    Supervisor <-->|login, review actions,<br/>student roster, messages| System
    Admin <-->|login, platform stats,<br/>user/faculty data| System
    System -->|forecast request| Weather
    Weather -->|weather data| System
    System -->|image requests| Images
    Images -->|image bytes| System
```

### 6.2 Level 1 — Major Process Decomposition

```mermaid
flowchart TB
    Student(("Student"))
    Supervisor(("Supervisor"))
    Admin(("Administrator"))

    P1["1.0<br/>Authenticate User"]
    P2["2.0<br/>Manage Projects"]
    P3["3.0<br/>Manage Submissions<br/>(Review Queue)"]
    P4["4.0<br/>Manage Meetings & Calendar"]
    P5["5.0<br/>Messaging"]
    P6["6.0<br/>Notifications"]
    P7["7.0<br/>Analytics"]
    P8["8.0<br/>Content & Directory<br/>(News, Gallery, Departments, Students)"]
    P9["9.0<br/>Admin Oversight"]

    D1[("D1 User")]
    D2[("D2 Project")]
    D3[("D3 Submission")]
    D4[("D4 Meeting / CalendarEvent")]
    D5[("D5 Conversation / Message")]
    D6[("D6 Notification")]
    D7[("D7 Activity")]
    D8[("D8 Content / Comment / GalleryImage / Department")]

    Student -->|credentials| P1
    Supervisor -->|credentials| P1
    Admin -->|credentials| P1
    P1 <--> D1

    Student -->|create/edit/delete/view| P2
    Supervisor -->|create/edit/delete/view| P2
    Admin -->|create/edit/delete/view| P2
    P2 <--> D2

    Student -->|submit report| P3
    Supervisor -->|approve/reject| P3
    P3 <--> D3
    P3 -.->|reads supervisorId from| D2

    Student -->|schedule/view| P4
    Supervisor -->|schedule/view| P4
    Admin -->|create global event| P4
    P4 <--> D4

    Student -->|send/receive| P5
    Supervisor -->|send/receive| P5
    Admin -->|send/receive| P5
    P5 <--> D5

    Student -->|read/archive/clear| P6
    Supervisor -->|read/archive/clear| P6
    Admin -->|read/archive/clear| P6
    P6 <--> D6

    Student -->|view| P7
    Supervisor -->|view| P7
    Admin -->|view| P7
    P7 -.->|aggregates| D2
    P7 -.->|aggregates| D3
    P7 -.->|aggregates| D7

    Student -->|browse/comment| P8
    Supervisor -->|browse/comment| P8
    Admin -->|browse/comment| P8
    P8 <--> D8

    Admin -->|view stats, manage users| P9
    P9 -.->|reads| D1
    P9 -.->|reads| D8
```

---

## 7. Deployment Diagram

*(Reproduced from `SYSTEM_ARCHITECTURE.md` §19 — see that document for the accompanying narrative on why this is the actual, self-hosted model rather than a serverless one, and what would need to change for Vercel-style deployment.)*

```mermaid
graph TB
    subgraph Host["Single host / VM / container"]
        Proc["Node/Bun process<br/>.next/standalone/server.js<br/>listens on :3000"]
        Disk["Local disk<br/>db/custom.db, public/uploads/, download/"]
    end
    subgraph OptionalHost["Optional separate process (same or different host)"]
        Chat["chat-service (socket.io)<br/>listens on :3001"]
    end
    Browser["Client browsers"] -->|HTTPS/HTTP :3000| Proc
    Proc --> Disk
    Browser -.->|WebSocket :3001, optional| Chat
    External1["api.open-meteo.com"] -.-> Proc
    External2["api.dicebear.com / images.unsplash.com"] -.-> Browser
```

---

## 8. Component Diagram

*(Reproduced from `SYSTEM_ARCHITECTURE.md` §18.)*

```mermaid
graph TD
    subgraph "src/app"
        Page["page.tsx (SPA shell)"]
        Layout["layout.tsx"]
    end
    subgraph "src/components/app"
        Sidebar["sidebar.tsx"]
        CmdK["command-palette.tsx"]
        NotifPanel["notification-panel.tsx"]
        Marketing["marketing-shell.tsx"]
        Footer["footer.tsx"]
    end
    subgraph "src/components/views (26 files)"
        Dashboard["dashboard.tsx"]
        Projects["projects.tsx / project-detail.tsx / project-form-dialog.tsx"]
        Meetings["meetings.tsx / meeting-detail.tsx"]
        Calendar["calendar.tsx"]
        ReviewQueue["review-queue.tsx"]
        MyStudents["my-students.tsx"]
        MyProjects["my-projects.tsx"]
        Notifications["notifications.tsx"]
        Analytics["analytics.tsx"]
        Messages["messages.tsx"]
        Admin["admin.tsx"]
        Directories["departments.tsx / department-detail.tsx / students.tsx / student-profile.tsx"]
        NewsGallery["news.tsx / news-detail.tsx / gallery.tsx"]
        Public["landing.tsx / features.tsx / events.tsx / faq.tsx / login.tsx"]
    end
    subgraph "src/components (shared)"
        UIShared["ui-shared.tsx"]
        UIPrims["ui/* (48 shadcn primitives)"]
    end
    subgraph "src/lib"
        StoreLib["store.ts (Zustand)"]
        ConstLib["constants.ts"]
        DBLib["db.ts (Prisma singleton)"]
        PwLib["password.ts"]
        UtilsLib["utils.ts (cn, parseJson)"]
        SocketLib["socket.ts"]
    end

    Page --> Sidebar
    Page --> Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Directories & NewsGallery & Public
    Sidebar --> StoreLib
    Sidebar --> ConstLib
    Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Directories & NewsGallery --> UIShared
    UIShared --> UIPrims
    Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Directories & NewsGallery --> UIPrims
    Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Directories & NewsGallery --> StoreLib
    Messages --> SocketLib
    Projects --> UtilsLib
    Page --> DBLib
```

---

## 9. State Diagrams

The system has two real, code-enforced state machines — `Project.status` and `Submission.status` — plus one simple boolean toggle (`CalendarEvent.isCompleted`). All three are shown below exactly as the API allows transitions (see `API_GUIDE.md`); no state or transition is invented.

### 9.1 Project Status

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: POST /api/projects<br/>(default status)
    IN_PROGRESS --> UNDER_REVIEW: PUT /api/projects/[id]<br/>{ status }
    UNDER_REVIEW --> IN_PROGRESS: PUT /api/projects/[id]<br/>{ status }
    IN_PROGRESS --> COMPLETED: PUT /api/projects/[id]<br/>{ status }
    UNDER_REVIEW --> COMPLETED: PUT /api/projects/[id]<br/>{ status }
    IN_PROGRESS --> OVERDUE: PUT /api/projects/[id]<br/>{ status }
    UNDER_REVIEW --> OVERDUE: PUT /api/projects/[id]<br/>{ status }
    OVERDUE --> IN_PROGRESS: PUT /api/projects/[id]<br/>{ status }
    COMPLETED --> [*]: DELETE /api/projects/[id]
    IN_PROGRESS --> [*]: DELETE /api/projects/[id]
    UNDER_REVIEW --> [*]: DELETE /api/projects/[id]
    OVERDUE --> [*]: DELETE /api/projects/[id]

    note right of IN_PROGRESS
        The API validates status against exactly these
        4 values and otherwise rejects the request (400).
        Any status can transition to any other status —
        there is no enforced linear lifecycle order in
        the code (e.g. COMPLETED can be reopened to
        IN_PROGRESS), also reachable via Kanban drag-and-drop.
    end note
```

### 9.2 Submission Status

```mermaid
stateDiagram-v2
    [*] --> PENDING: POST /api/submissions<br/>(always starts PENDING)
    PENDING --> APPROVED: PATCH { action: APPROVE }<br/>sets reviewedAt
    PENDING --> CHANGES_REQUESTED: PATCH { action: REJECT }<br/>sets reviewedAt + feedback
    APPROVED --> [*]: PATCH { action: DELETE }
    CHANGES_REQUESTED --> [*]: PATCH { action: DELETE }
    PENDING --> [*]: PATCH { action: DELETE }

    note right of PENDING
        This is a strictly one-way transition in the
        current implementation: there is no API action
        that moves CHANGES_REQUESTED or APPROVED back to
        PENDING (e.g. a "resubmit" flow does not exist —
        a student would need to create a brand new
        Submission row instead).
    end note
```

### 9.3 Calendar Event Completion (simple toggle)

```mermaid
stateDiagram-v2
    [*] --> Incomplete: POST /api/calendar<br/>(isCompleted defaults false)
    Incomplete --> Completed: PUT /api/calendar<br/>{ isCompleted: true }
    Completed --> Incomplete: PUT /api/calendar<br/>{ isCompleted: true } (toggle)
    Incomplete --> [*]: DELETE /api/calendar
    Completed --> [*]: DELETE /api/calendar
```

---

## Cross-References

| Diagram | Canonical source if this file and another ever disagree |
|---|---|
| Deployment, Component, Auth Sequence, File Upload Sequence | `SYSTEM_ARCHITECTURE.md` |
| ER Diagram | `DATABASE_GUIDE.md` |
| Use Case, Activity, Class, DFD, State, Submit/Review Sequence | This document (no other doc currently duplicates these) |

If the codebase changes in a way that affects any diagram above, update it here **and** in its canonical source (if different) in the same change, per the standing documentation-synchronization rule in `PROJECTFLOW_RULES.md` §15 and `MASTER_INDEX.md`.
