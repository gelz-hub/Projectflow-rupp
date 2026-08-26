# ProjectFlow — System Architecture

> Describes the architecture as it actually exists in the codebase, including its real limitations. Where a diagram shows something aspirational (e.g. a session layer that doesn't exist yet), it is explicitly labeled "not implemented."

## 1. High-Level System Overview

ProjectFlow is a single Next.js 16 application that serves both its UI and its own JSON API from one process. There is no separate backend service (except an optional, independent real-time chat mini-service). The client is effectively a single-page app: one root route renders one of ~25 "views" based on client-side state, not URL-based routing.

```mermaid
graph TB
    subgraph Client["Browser"]
        SPA["Next.js Client Shell<br/>(src/app/page.tsx)<br/>Zustand store drives 'view' state"]
    end

    subgraph Server["Next.js Server (single process, Turbopack)"]
        Routes["~30 API Route Handlers<br/>src/app/api/**/route.ts"]
        Prisma["Prisma Client singleton<br/>src/lib/db.ts"]
    end

    subgraph Data["Data"]
        SQLite[("SQLite file<br/>db/custom.db")]
        Uploads["public/uploads/<br/>(chat attachments)"]
        Download["download/<br/>(generated .docx proposals)"]
    end

    subgraph Optional["Optional, separate process"]
        ChatSvc["mini-services/chat-service<br/>socket.io real-time server<br/>(port 3001, independent of the Next.js app)"]
    end

    SPA -->|fetch/JSON| Routes
    Routes --> Prisma --> SQLite
    Routes --> Uploads
    Routes --> Download
    SPA -.->|socket.io-client<br/>optional, degrades to HTTP polling if absent| ChatSvc
```

**Key architectural facts:**
- No Next.js file-based page routing beyond the single root route — navigation is `useAppStore().navigate(viewId, params)`, not `next/link`/`useRouter`.
- No middleware (`middleware.ts` does not exist anywhere in the project).
- No server-verified session (see §4).
- The chat mini-service is entirely optional; the messaging UI falls back to plain HTTP (`POST /api/messages`) when the socket connection is unavailable.

## 2. Frontend Architecture

```mermaid
graph TD
    Page["src/app/page.tsx<br/>root shell: reads view from store,<br/>picks a portal shell by role,<br/>renders the matching view component inside it"]
    Store["Zustand store<br/>src/lib/store.ts<br/>view, params, user, theme, widgets,<br/>sidebarOpen, notifPanelOpen, commandOpen<br/>(persisted subset -&gt; localStorage)"]
    Views["src/components/views/*<br/>31 view components"]
    Shared["src/components/ui-shared.tsx<br/>AvatarStack, ProgressRing, StatusPill,<br/>SmartImage, EmptyState, SectionHeading"]
    UI["src/components/ui/*<br/>25 shadcn/Radix primitives (pruned to only those in use)"]
    Portals["src/components/portals/*<br/>user-portal/ + admin-portal/ shells,<br/>sidebar+topbar per portal, shared/ chrome"]
    App["src/components/app/*<br/>command-palette, notification-panel,<br/>marketing-shell, footer"]
    Hooks["src/hooks/*<br/>useFetch, useAudioRecorder"]

    Page --> Store
    Page --> Views
    Page --> Portals
    Page --> App
    Views --> Shared
    Views --> UI
    Views --> Hooks
    Portals --> Store
    App --> Store
    Hooks -->|fetch()| API["/api/* route handlers"]
```

- **State management**: Zustand only (no Redux, no Context-based global state, no TanStack Query — that dependency was removed as unused during a cleanup pass). The store is a single flat object (`AppState` in `store.ts`) covering navigation, auth, theme, sidebar/dialog open-state, and dashboard widget preferences. Only `{ theme, widgets, hiddenWidgets, favourites, user }` are persisted to `localStorage`; navigation state resets on reload.
- **Data fetching**: a small custom hook, `useFetch<T>(url, deps)` (`src/hooks/use-fetch.ts`), wraps `fetch` + `useState`/`useEffect` and exposes `{ data, loading, error, refetch, setData }`. Every view that reads from the API uses this hook directly — there is no shared query cache, no request deduplication, and no automatic revalidation beyond each hook's own `refetch()`.
- **Component layering**: `views/*` (page-level) → `ui-shared.tsx` (cross-view shared building blocks) → `ui/*` (generic shadcn primitives). New shared logic should be added at the `ui-shared.tsx` layer, not duplicated per view (see `PROJECTFLOW_RULES.md`).
- **Portal layering** (added in the User/Admin portal split): `page.tsx` selects `UserPortalShell` (Student/Supervisor) or `AdminPortalShell` (Admin) based on `user.role`, each rendering its own sidebar + topbar around the same `views/*` components. Both portals share `src/components/portals/shared/*` (logo button, account-footer dropdown, theme toggle, notification bell) rather than duplicating that chrome — this is purely a presentation-layer split; navigation (`navigate(view, params)`), auth, RBAC, and every API route are completely unchanged by it. See §2 note below and §18's diagram note for the full explanation.

## 3. Backend Architecture

Every API route is a plain Next.js Route Handler — an exported async `GET`/`POST`/`PUT`/`PATCH`/`DELETE` function in a `route.ts` file. There is no framework layer on top (no tRPC, no GraphQL, no shared middleware/guard).

```mermaid
graph LR
    Req["Incoming request"] --> Handler["Route handler function<br/>(GET/POST/PUT/PATCH/DELETE)"]
    Handler --> Validate{"Inline validation<br/>(varies by route — see API_GUIDE.md)"}
    Validate -->|invalid| Err["NextResponse.json({error}, {status: 400/404/409})"]
    Validate -->|valid| DB["db.<model>.findMany/create/update/delete<br/>via Prisma Client"]
    DB --> Resp["NextResponse.json({item}/{items})"]
```

- No authentication guard exists at this layer — every route is reachable by anyone who can reach the server, regardless of role or login state (see §4/§5).
- Validation is applied per-route, inline, by hand — there is no shared schema-validation middleware (despite `zod` being a dependency, it is not used in the API layer as of this writing).
- Full endpoint-by-endpoint detail (params, validation, auth, request/response shape) is in `API_GUIDE.md`.

## 4. Authentication Flow

There is **no server-verified session** anywhere in this application. Login is a single stateless credential check; the client is trusted afterward.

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

- Password hashing: `src/lib/password.ts` — Node's built-in `crypto.scryptSync`, 16-byte random salt, 64-byte derived key, stored as `"salt:hash"` hex; comparison via `timingSafeEqual` (constant-time). No bcrypt/argon2 dependency.
- **After login, there is no token, cookie, or signed session of any kind.** The client simply holds the returned user object in memory/localStorage. A couple of routes (`GET /api/auth/me`, the `follow` routes) accept an `x-user-id` HTTP header as a stand-in for "who is calling" — this header is set by the client itself and is **never cryptographically verified**, making it trivially spoofable by anyone calling the API directly (not just through the UI).
- `next-auth` is listed in `package.json` but is not imported or wired up anywhere — it plays no role in this flow.

## 5. Authorization / Role-Based Access

Authorization is enforced **exclusively on the client**, via the Zustand store, not the server.

```mermaid
flowchart TD
    Login["User logs in, role stored in Zustand"] --> Nav["Sidebar renders NAV_ITEMS<br/>filtered by canAccess(role, item.id)"]
    Nav --> Click["User clicks a nav item"]
    Click --> Guard{"canAccess(role, view)?<br/>(src/app/page.tsx effect + sidebar filter)"}
    Guard -->|no| Block["View not rendered / redirected"]
    Guard -->|yes| Render["View component renders,<br/>calls its own API routes"]
    Render --> APICall["API route handler"]
    APICall --> NoServerCheck["⚠️ No server-side role check here.<br/>The API trusts whatever the client sends."]
    NoServerCheck --> DB[(SQLite)]
```

- `canAccess(role, view)` and `ROLE_VIEWS` (both in `src/lib/store.ts`) are the entire authorization system. They gate which **views** render and which **nav items** appear — they do **not** gate API calls.
- Practical consequence: a STUDENT-role client could call `PATCH /api/submissions` with `action: APPROVE` directly (bypassing the UI) and it would succeed, because the API layer has no role check. This is a known, documented architectural gap (see `PROJECTFLOW_RULES.md` §11 and the Roadmap's Technical Debt #1) — not something to paper over in documentation, and a priority item if this project moves toward real deployment.
- Full role-by-role permission tables are in `PERMISSIONS.md`; the view-accessibility matrix is in `FEATURE_MATRIX.md`.

## 6. API Request Flow (typical mutating request)

```mermaid
sequenceDiagram
    participant V as View component (e.g. ProjectFormDialog)
    participant H as useFetch / fetch()
    participant R as Route handler (e.g. POST /api/projects)
    participant P as Prisma Client
    participant D as SQLite

    V->>V: Client-side validate() — inline field checks
    alt validation fails
        V-->>V: Show inline errors, toast.error, no request sent
    else validation passes
        V->>H: fetch(url, {method, body: JSON.stringify(payload)})
        H->>R: HTTP request
        R->>R: Parse + validate body (required fields, referenced-id existence)
        alt invalid
            R-->>H: 400/404/409 { error }
            H-->>V: res.ok === false
            V-->>V: toast.error(...)
        else valid
            R->>P: db.<model>.create/update/delete(...)
            P->>D: SQL
            D-->>P: row(s)
            P-->>R: result
            R-->>H: 200/201 { item }
            H-->>V: res.ok === true
            V-->>V: toast.success(...), refetch() or optimistic update
        end
    end
```

This exact pattern (client validation → API validation → Prisma → response → toast) is the established convention across the app's mutating flows (Projects, Meetings, Calendar, Submissions). New mutating flows should follow it.

## 7. File Upload Flow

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
        C->>API: XMLHttpRequest POST multipart/form-data<br/>(tracks upload progress client-side)
        API->>API: Re-validate content-type, extension, size, non-zero
        API->>API: Generate filename = randomUUID() + original extension
        API->>FS: writeFile(uploads/<uuid>.<ext>)
        FS-->>API: written
        API-->>C: 200 { file: {url, originalName, fileName, size, sizeLabel, mimeType, extension, isImage} }
        C-->>U: Preview attached, ready to send with the message
    end
```

- Server-side re-validation is deliberate defense-in-depth — the client-side check alone is not trusted.
- The server never trusts the client's original filename for storage; it always writes under a freshly generated UUID.
- No virus/content scanning, no per-user storage quota, no auth check on who may upload.

## 8. State Management

Covered in detail in §2. Summary: Zustand is the single source of client state, with a `persist` middleware writing a deliberately small subset (`theme`, `widgets`, `hiddenWidgets`, `favourites`, `user`) to `localStorage`. All server data is fetched ad hoc per view via `useFetch` with no shared cache — two views open at the same time (not possible in this single-view-at-a-time shell, but relevant if that ever changes) would each hold their own independent copy of the same underlying data.

## 9. Error Handling

- **API layer**: validation failures return `NextResponse.json({ error: "message" }, { status: 400|404|409 })`. Unhandled exceptions (e.g. Prisma throwing on a not-found update) are **not** caught by a global handler — Next.js's default behavior returns a generic 500. Several routes have explicit existence checks specifically to avoid this (see `API_GUIDE.md` for which do and don't); this is inconsistent across routes and tracked as technical debt.
- **Client layer**: every mutating `fetch` call in the view layer is wrapped in `try/catch` with `res.ok` checked before treating a request as successful; failures show a `sonner` toast (`toast.error(...)`) rather than failing silently or crashing the view. This convention is enforced by the audit history (a prior bug showed a success toast even when the request failed; fixed and now the standard).
- **No error boundary** component was found wrapping the view tree — an unexpected render-time exception in a view would surface as Next.js's default client error overlay (dev) or a blank/broken page (production), not a graceful in-app fallback.

## 10. Security Architecture

Summarized here; full detail and rationale in **[`SECURITY.md`](./SECURITY.md)** (see also `PROJECTFLOW_RULES.md` §11 for the corresponding development rules).

| Concern | Current state |
|---|---|
| Password storage | scrypt-hashed, salted, constant-time compared. Never returned by any API response (`omit: {password: true}` everywhere). |
| Session/authentication token | **None.** No cookie, JWT, or server session. `x-user-id` header is client-supplied and unverified. |
| Authorization | Client-side only (`canAccess`/`ROLE_VIEWS`). No server-side role enforcement on any API route. |
| Input validation | Present on most, not all, routes — see `API_GUIDE.md` for the per-route breakdown. |
| File upload | Extension allowlist + size cap + server-generated filenames. No content/virus scanning. |
| Rate limiting | None anywhere. |
| CORS | No explicit CORS configuration in the Next.js app (same-origin only by default); the separate optional chat mini-service has its own independent CORS config not covered by this app's code. |
| SQL injection | Not applicable in practice — all queries go through Prisma's parameterized query builder, no raw SQL string concatenation found anywhere. |
| XSS | No `dangerouslySetInnerHTML` usage found except in the shadcn `chart.tsx` primitive, which renders CSS custom properties from a config object (not user-supplied text) — low risk. |
| Secrets | Only `DATABASE_URL` (a local file path, not a real secret) exists as an environment variable. |

**This is a university-project-appropriate security posture, not a production-hardened one.** Treat the missing session layer as the top-priority item before any real (non-demo) deployment.

## 11. Deployment Architecture

```mermaid
graph TB
    subgraph Build["Build (bun run build)"]
        NB["next build --> .next/standalone"]
        Copy["cp .next/static + public/ into .next/standalone/"]
    end
    subgraph Run["Run (bun run start)"]
        Server["bun .next/standalone/server.js<br/>NODE_ENV=production"]
    end
    subgraph FS["Filesystem (must be persistent)"]
        DB[("db/custom.db")]
        UP["public/uploads/"]
        DL["download/"]
    end

    NB --> Copy --> Server
    Server --> DB
    Server --> UP
    Server --> DL
```

- `next.config.ts` sets `output: "standalone"` — the app is designed to be deployed as a self-contained Node/Bun process plus its copied static/public assets, not as a serverless-function-per-route deployment.
- The SQLite database is a **single file on local disk** (`db/custom.db`, referenced via a relative `DATABASE_URL=file:../db/custom.db`). This means: no built-in replication, no separate database server, and the deployment target must provide persistent (not ephemeral) disk storage across restarts, or all data is lost. This rules out naive deployment to a purely stateless/serverless platform without an external volume or a switch to a hosted database.
- `public/uploads/` and `download/` are also plain local-disk directories with the same persistence requirement.
- There is no containerization file (no `Dockerfile`) in the repository as inspected.

## 12. External Services

| Service | Purpose | Required? |
|---|---|---|
| Open-Meteo (`api.open-meteo.com`) | Weather widget data (`GET /api/weather`), hardcoded to Phnom Penh coordinates, 600s revalidation | No — falls back to a hardcoded payload (`fallback: true`) on any fetch failure, still returns HTTP 200 |
| `api.dicebear.com` | Generates all seeded avatar images (avataaars style) | Only for seed data / avatar rendering — a failed image load just shows the initials fallback |
| `images.unsplash.com` | Cover images for departments, projects, news, gallery (seed data references specific photo IDs) | Only for imagery — `SmartImage` shows a skeleton/shimmer if it fails to load |
| Optional chat mini-service (`mini-services/chat-service`, port 3001) | Real-time message delivery via socket.io | No — messaging fully works over plain HTTP if this isn't running |

No payment processors, no email/SMS providers, no cloud storage providers, and no third-party auth providers (despite `next-auth` being present, unused) are integrated.

## 13. Environment Variables

| Variable | Value (local dev) | Purpose |
|---|---|---|
| `DATABASE_URL` | `file:../db/custom.db` | Relative-path SQLite connection string, resolved relative to `prisma/schema.prisma`'s location |

This is the **only** environment variable the application reads. There is no `.env.example` beyond what's already in `.env`, and no secrets (API keys, session signing keys) exist because no feature currently requires one.

## 14. Performance Considerations

- `useFetch` performs no caching/deduplication — navigating away and back to the same view re-fetches from scratch every time. Acceptable at current usage scale; would benefit from a real cache (e.g., actually adopting the already-installed `@tanstack/react-query`) if usage grows.
- Several API routes load an entire table with no `where` filter and then filter/match in JavaScript (`analytics`, `users/[id]`, `conversations` — see `PROJECTFLOW_RULES.md` §9 and the Roadmap's Technical Debt #2). Fine at demo-data volume (dozens of rows); would need real filtering/pagination at scale.
- `src/lib/db.ts` logs every SQL query (`log: ['query']`) unconditionally, including in production — adds overhead and log noise that should be gated to development only.
- `GET /api/proposals/generate` spawns a synchronous child process (up to a 45s timeout) on every single request with no caching or rate limiting — repeated clicks could pile up concurrent document-generation processes.
- Images are served directly from Unsplash/Dicebear URLs (no local optimization/proxying), relying on those third parties' own performance.

## 15. Scalability Considerations

This system is architected for a **single-institution, moderate-user-count demo/coursework deployment**, not multi-tenant or high-concurrency production use:

- SQLite is a single-writer-at-a-time database file — it will not scale to high write concurrency the way a networked database (Postgres/MySQL) would. Migrating the `DATABASE_URL`/provider in `schema.prisma` would be the path to real horizontal scale, but no code currently assumes or prepares for that migration (e.g., no connection pooling concerns addressed).
- No caching layer (Redis or similar) exists anywhere.
- No queue/background-job system exists — the proposal generation endpoint runs synchronously in the request/response cycle rather than being offloaded.
- No pagination on several list endpoints (see §14) — response payload size grows linearly with table size with no upper bound beyond an optional `limit` param that not all routes accept.

## 16. Current Limitations

(Consolidated from the sections above and `PROJECTFLOW_ROADMAP.md`'s Technical Debt list — repeated here because "architecture" and "known limitations" are the same document to most readers.)

1. Server-side role/ownership authorization is not yet applied to every route — a real signed-cookie session now exists (`src/lib/session.ts`, `src/proxy.ts`) and role checks (`src/lib/auth-server.ts::requireRole()`) cover the routes added/touched by the auth+RBAC pass, but older routes (e.g. `PUT /api/users/[id]/profile`) still have no ownership check. See `SECURITY.md` §2, `KNOWN_ISSUES.md`.
2. ~~Notifications were a single global, unscoped feed.~~ Fixed — `Notification.recipientId` is now read/written throughout; see `API_GUIDE.md`.
3. Several full-table-scan query patterns that don't scale past demo-data volume.
4. `next-auth` is installed but entirely unused/unwired.
5. SQL query logging is unconditionally on, even in production.
6. No automated test suite.
7. No rate limiting or CORS policy beyond same-origin defaults.
8. SQLite + local-disk uploads/downloads require persistent storage at deploy time — not compatible with a purely ephemeral/stateless hosting target as-is.

## 17. Future Improvements

See `PROJECTFLOW_ROADMAP.md` §"Next Priorities" for the ranked list. Architecturally, the highest-leverage single change would be introducing a real server-verified session (JWT or signed cookie), because it unblocks safely closing several of the other gaps above (per-recipient notifications, server-side role enforcement, per-user rate limiting) that are currently deferred specifically because there's no verified identity to key them on.

## 18. Component Diagram

```mermaid
graph TD
    subgraph "src/app"
        Page["page.tsx (SPA shell — picks a portal shell by role)"]
        Layout["layout.tsx"]
    end
    subgraph "src/components/portals"
        UserShell["user-portal/shell.tsx (Student/Supervisor)"]
        AdminShell["admin-portal/shell.tsx (Admin)"]
        UserSidebar["user-portal/sidebar.tsx + topbar.tsx"]
        AdminSidebar["admin-portal/sidebar.tsx + topbar.tsx"]
        PortalShared["shared/ (portal-logo, sidebar-user-footer, theme-toggle, notification-bell)"]
    end
    subgraph "src/components/app"
        CmdK["command-palette.tsx"]
        NotifPanel["notification-panel.tsx"]
        Marketing["marketing-shell.tsx"]
        Footer["footer.tsx (User Portal only — Admin Portal omits it)"]
    end
    subgraph "src/components/views (30 files)"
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
        Admin["admin.tsx (incl. former Coordinator tabs: Supervisors, Proposals)"]
        Proposals["proposals.tsx / proposal-detail.tsx"]
        Settings["settings.tsx"]
        AuditLogs["audit-logs.tsx (honest placeholder)"]
        Directories["departments.tsx / department-detail.tsx / students.tsx / student-profile.tsx"]
        NewsGallery["news.tsx / news-detail.tsx / gallery.tsx"]
        Public["landing.tsx / features.tsx / events.tsx / faq.tsx / login.tsx"]
    end
    subgraph "src/components (shared)"
        UIShared["ui-shared.tsx"]
        UIPrims["ui/* (shadcn primitives, pruned to only those in use)"]
    end
    subgraph "src/lib"
        StoreLib["store.ts (Zustand)"]
        ConstLib["constants.ts"]
        DBLib["db.ts (Prisma singleton)"]
        PwLib["password.ts"]
        SessionLib["session.ts / auth-server.ts"]
        UtilsLib["utils.ts (cn, parseJson)"]
        SocketLib["socket.ts"]
    end

    Page --> UserShell & AdminShell
    UserShell --> UserSidebar
    AdminShell --> AdminSidebar
    UserSidebar & AdminSidebar --> PortalShared
    UserSidebar --> StoreLib
    AdminSidebar --> StoreLib
    Page --> Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Proposals & Settings & AuditLogs & Directories & NewsGallery & Public
    Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Proposals & Directories & NewsGallery --> UIShared
    UIShared --> UIPrims
    Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Proposals & Directories & NewsGallery --> UIPrims
    Dashboard & Projects & Meetings & Calendar & ReviewQueue & MyStudents & MyProjects & Notifications & Analytics & Messages & Admin & Proposals & Directories & NewsGallery --> StoreLib
    Messages --> SocketLib
    Projects --> UtilsLib
    Page --> DBLib
```

**Portal routing note**: the "portal split" (User Portal for Student/Supervisor vs. Admin Portal for Admin) is a **presentation-layer choice only** — `page.tsx` picks which shell wraps the active view based on `user.role`. It does not introduce real Next.js file-based routes; the app remains a single-URL SPA where `useAppStore().navigate(view, params)` drives what renders, exactly as before. `AdminView` additionally reads an optional `params.tab` (set by the Admin Portal sidebar's per-tab nav items) to deep-link into a specific tab — including its Supervisors and Proposals tabs, which absorbed a since-removed Coordinator role's responsibilities (see `worklog.md`'s `remove-coordinator-role` entry) — with a small `React.useState`/`useEffect` pair keeping the `Tabs` component controlled so repeated nav clicks between tabs on the same view actually switch tabs (Radix `Tabs`' `defaultValue` only applies once, on first mount).

## 19. Deployment Diagram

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

There is no evidence of a configured reverse proxy, CDN, or multi-instance load-balancing setup in the repository — deployment as inspected is a single-process, single-host model.

## 20. Permission Flow

```mermaid
flowchart TD
    Start(["Any user, any role, or no login"]) --> HasUser{"user in Zustand store?"}
    HasUser -->|no| PublicOnly["Only landing/features/events/faq/login views accessible<br/>(canAccess returns true unconditionally for these 5)"]
    HasUser -->|yes| RoleCheck{"user.role"}
    RoleCheck -->|STUDENT| StudentViews["ROLE_VIEWS.STUDENT:<br/>dashboard, news(-detail), gallery, departments(-detail),<br/>students, student-profile, projects(-detail), analytics,<br/>calendar, meetings(-detail), notifications,<br/>my-projects, messages"]
    RoleCheck -->|SUPERVISOR| SupervisorViews["ROLE_VIEWS.SUPERVISOR:<br/>same as STUDENT but<br/>review-queue + my-students<br/>instead of my-projects"]
    RoleCheck -->|ADMIN| AdminViews["ROLE_VIEWS.ADMIN:<br/>same base set plus<br/>admin (Campus Administration)<br/>instead of my-projects/review-queue/my-students"]
    StudentViews --> APINote
    SupervisorViews --> APINote
    AdminViews --> APINote
    APINote["⚠️ Every API route is reachable regardless of this check —<br/>enforcement is client-side/UI-level only, not server-side"]
```
