# ProjectFlow — Design System

> Documents the UI system as actually implemented in `src/app/globals.css`, `tailwind.config.ts`, and `src/components/ui/`. This project runs **two parallel token systems** — a main OKLCH-based app theme and a separate hex-based marketing/landing theme — both are documented below because both are real and both are in active use.

## 1. Color Palette

### 1.1 Main app theme (OKLCH, `:root` / `.dark` in `globals.css`, bridged through Tailwind v4's `@theme inline`)

All app views (dashboard, projects, calendar, etc.) use this palette. Every token is defined for both light (`:root`) and dark (`.dark`) mode.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--background` | `oklch(0.99 0.005 95)` | `oklch(0.16 0.01 240)` | Page background |
| `--foreground` | `oklch(0.18 0.01 240)` | `oklch(0.97 0.005 95)` | Default text |
| `--primary` | `oklch(0.55 0.13 165)` (emerald-700) | `oklch(0.7 0.14 165)` (emerald-400) | Primary buttons, active nav, links |
| `--accent` | `oklch(0.72 0.14 70)` (warm amber-500) | `oklch(0.78 0.14 70)` | Secondary highlight, "featured" badges |
| `--destructive` | `oklch(0.58 0.22 27)` | `oklch(0.65 0.2 22)` | Delete actions, error states |
| `--success` | `oklch(0.6 0.13 155)` | `oklch(0.7 0.13 155)` | Completed/approved states |
| `--warning` | `oklch(0.72 0.14 70)` | `oklch(0.78 0.14 70)` | Under-review/pending states |
| `--info` | `oklch(0.6 0.1 220)` | `oklch(0.7 0.1 220)` | Informational badges |
| `--card`, `--popover`, `--muted`, `--border`, `--input`, `--ring` | (full OKLCH set) | (full OKLCH set) | Standard surface/border/focus tokens |
| `--chart-1` … `--chart-5` | (OKLCH set) | (OKLCH set) | Recharts series colors |
| `--sidebar*` | (dedicated sidebar OKLCH set) | (dedicated sidebar OKLCH set) | Sidebar-specific surface/border/accent |

Every token is exposed to Tailwind via `@theme inline` (e.g. `--color-primary: var(--primary)`), so use standard Tailwind classes (`bg-primary`, `text-foreground`, `border-border`) rather than raw CSS variables in new components.

### 1.2 Marketing/landing theme (hex, `--saas-*` tokens, also in both `:root` and `.dark`)

A **separate, hex-based** token set powers the public-facing marketing surfaces only (`landing.tsx`, `features.tsx`, `login.tsx`'s outer chrome, `marketing-shell.tsx`, `faq.tsx`, `events.tsx`) via classes prefixed `saas-` / `btn-saas-*`. This is intentionally a different visual system from the app-proper OKLCH theme — do not mix `saas-*` classes into authenticated app views or vice versa.

| Token | Value | Used for |
|---|---|---|
| `--saas-emerald` | `#10B981` | Primary brand color on marketing pages |
| `--saas-amber` | `#F59E0B` | Secondary accent on marketing pages |
| `--saas-bg`, `--saas-surface`, `--saas-card`, `--saas-border`, `--saas-text`, `--saas-text-2` | (hex set, light/dark variants) | Marketing page surfaces/text |
| `--saas-success` | (hex) | Marketing success indicators |
| `--saas-nav-bg`, `--saas-glow` | (hex) | Sticky nav background, glow/hero effects |

### 1.3 Status color mapping (semantic, used everywhere)

`StatusPill` (in `ui-shared.tsx`) is the canonical status-to-color mapping — reuse it rather than re-deriving colors per view:

| Status | Style |
|---|---|
| `IN_PROGRESS` | `bg-info/15 text-info` |
| `UNDER_REVIEW` | `bg-warning/15 text-warning` |
| `COMPLETED` | `bg-success/15 text-success` |
| `OVERDUE` | `bg-destructive/15 text-destructive` |
| `SCHEDULED` | `bg-info/15 text-info` |
| (unrecognized) | `bg-muted text-muted-foreground` (safe fallback) |

Role badge colors (`ROLE_COLORS` in `src/lib/store.ts`): `STUDENT` → `bg-info/15 text-info`, `SUPERVISOR` → `bg-accent/15 text-accent-foreground`, `ADMIN` → `bg-destructive/15 text-destructive`.

## 2. Typography

- Base font: Inter (loaded via `var(--font-inter)`, referenced explicitly in marketing views' inline `style={{fontFamily:'var(--font-inter)'}}`).
- **Responsive fluid type scale** (CSS `clamp()`-based, defined in `globals.css` under "RESPONSIVE TYPOGRAPHY SYSTEM" — use these utility classes rather than fixed `text-*xl` sizes for page-level headings):

| Class | Size range | Use |
|---|---|---|
| `.saas-display` | 30px → 56px | Landing hero headline |
| `.saas-heading` | 24px → 36px | Section headings |
| `.saas-page-title` | 24px → 36px | In-app page titles (e.g. "Projects", "Analytics") |
| `.saas-section-title` | 18px → 24px | Sub-section headings |
| `.saas-card-title` | 16px → 18px | Card titles |
| `.saas-body` | fixed | Body copy |
| `.saas-lead` | fixed, larger | Lead/intro paragraph |
| `.saas-body-sm` | 13px fixed | Small print |
| `.saas-eyebrow` | fixed, small/uppercase | Eyebrow labels above headings |
| `.saas-stat-number` | 24px → 32px | Large stat figures |
| `.saas-badge` | fixed, small | Pill/badge text |

## 3. Grid System

- Tailwind's default 12-column-equivalent grid utilities (`grid-cols-*`) throughout — no custom grid framework.
- Standard content max-width: `max-w-7xl mx-auto` for most in-app views' outer container; `max-w-6xl`/`max-w-3xl`/`max-w-md` for narrower contexts (dialogs, marketing sections).
- Standard page padding: `p-4 sm:p-6 lg:p-8` (mobile → tablet → desktop step-up), consistently applied across view root containers.

## 4. Responsive Breakpoints

Tailwind v4 defaults, used as-is (no custom breakpoints defined in `tailwind.config.ts`):

| Breakpoint | Width | Verified role in this app |
|---|---|---|
| (base/mobile) | < 640px | Single-column stacked layouts, hamburger nav, compact "Start" pill instead of "Sign in" text |
| `sm:` | ≥ 640px | Two-column form grids begin, full button labels reappear |
| `md:` | ≥ 768px | Sidebar becomes sticky/persistent instead of an overlay drawer |
| `lg:` | ≥ 1024px | Multi-column dashboard/calendar layouts (e.g. calendar's 4-column grid) fully expand |
| `xl:` | ≥ 1280px | Widest grid layouts (4-column project/student grids) reach full column count |

Audited breakpoints used for manual/automated QA in this project's history: **Mobile ≈390px, Tablet ≈768px, Laptop ≈1366px, Desktop ≈1920px** (see `PROJECTFLOW_ROADMAP.md` — 135 automated overflow checks across these four widths found zero horizontal-scroll bugs as of the last audit).

## 5. Spacing

No custom spacing scale — Tailwind's default `4px`-increment scale (`gap-1`…`gap-8`, `p-1`…`p-12`, etc.) used directly. Common recurring values in this codebase: `gap-2`/`gap-3` for tight control clusters, `gap-4`/`gap-6` for card grids, `space-y-4`/`space-y-6` for stacked form fields and card sections.

## 6. Border Radius

Single `--radius` custom property (`0.75rem` / 12px) drives everything via Tailwind's `borderRadius` extension in `tailwind.config.ts`:

| Class | Formula | Pixels |
|---|---|---|
| `rounded-sm` | `var(--radius) - 4px` | 8px |
| `rounded-md` | `var(--radius) - 2px` | 10px |
| `rounded-lg` | `var(--radius)` | 12px |
| `rounded-xl` | `var(--radius) + 4px` | 16px |

Cards typically use `rounded-xl`; buttons and inputs typically use `rounded-md`/`rounded-lg`; avatar/pill shapes use `rounded-full`.

## 7. Shadows

- Standard Tailwind shadow utilities (`shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`) for card elevation and hover states (e.g. `hover:shadow-xl` on project cards).
- A dedicated "liquid glass" effect family in `globals.css` (`.glass`, `.glass-card`, `.liquid-glass`, `.liquid-glass-strong`, `.liquid-glass-primary`, `.glass-orb`, `.liquid-glass-hover`) combines backdrop-blur with soft custom box-shadows for an Apple-style frosted-glass look — used on the sticky header (`liquid-glass` class toggled on scroll) and select marketing surfaces. Use these existing classes rather than hand-rolling a new blur/shadow combination.
- Marketing-only shadow tokens (`--saas-*` shadow variables) back the `.btn-saas-primary`/`.saas-card` component classes — separate from the main app's shadow usage per §1.2.

## 8. Icons

**lucide-react** exclusively — every icon import across every view and component comes from this one library. Do not introduce a second icon set. Icon sizing follows Tailwind size utilities directly on the icon component (`className="h-4 w-4"` / `size-4` are both used interchangeably in this codebase — prefer `size-4` for new code as the more modern Tailwind v4 idiom, but don't churn existing `h-4 w-4` usages just for consistency).

## 9. Buttons

Single shared `Button` component (`src/components/ui/button.tsx`, shadcn pattern with `class-variance-authority`):

- **Variants**: `default` (primary filled), `outline`, `ghost`, `secondary`, `destructive`, `link`.
- **Sizes**: `default`, `sm`, `lg`, `icon` (square, icon-only).
- **Rule**: every `icon`-size button must carry an `aria-label` — this has been the single most common bug found across every audit pass in this project (see `PROJECTFLOW_RULES.md` §4).
- Marketing pages additionally use bespoke `.btn-saas-primary` / `.btn-saas-secondary` / `.btn-saas-pill-sm` / `.btn-saas-icon` classes (hex-token-based, §1.2) instead of the shadcn `Button` component — this split is intentional (marketing pages are visually distinct from the authenticated app), not an inconsistency to fix.

## 10. Cards

Shared `Card`/`CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter` primitives (`src/components/ui/card.tsx`). Common patterns observed across views:
- Grid/list item cards: `overflow-hidden`, `p-0 gap-0` (when a full-bleed cover image is used) with `hover:shadow-xl hover:-translate-y-1 transition-all duration-300` for a lift-on-hover effect.
- Stat/summary cards: plain `Card` + `CardContent` with a large number, label, and small trend indicator.
- Dialog-embedded cards used for grouped form sections.

## 11. Forms

- Every form field uses the shared `Label` + `Input`/`Textarea`/`Select`/`Checkbox` primitives from `src/components/ui/`.
- **Two field-count patterns coexist by design**: single-column stacked fields for narrow/simple forms, and `grid grid-cols-2 gap-3` paired-field rows (e.g. Date/Time, Duration/Location) collapsing to a single column below `sm:` — this pattern is used consistently in `ScheduleDialog` (meetings) and `ProjectFormDialog` (projects).
- Inline validation errors render as `<p className="text-xs text-destructive">` directly beneath the offending field, paired with `aria-invalid` on the input — see `ProjectFormDialog` for the reference implementation.
- Forms in this codebase are built with **plain `useState`**, not `react-hook-form`, despite `react-hook-form` + zod being listed dependencies — there is no consistent adoption of the form-library stack across views; don't assume either is universally in use.

## 12. Tables

**No `<Table>` component from `src/components/ui/table.tsx` is actually used anywhere in `src/components/views/`** (confirmed by search during the responsive audit). All "tabular" data (Admin user list, My Students roster, Review Queue) is instead built as responsive card/row `flex`/`grid` layouts with `SmartImage`/`Avatar` + text columns, which already reflow correctly at every breakpoint. If a genuine dense tabular view is added in the future, use the existing `ui/table.tsx` primitive and ensure it's wrapped in a horizontally-scrollable container on narrow viewports (it does not have this by default).

## 13. Dashboard Layouts

- Widget-based, role-aware dashboard (`dashboard.tsx`) driven by a `widgets: string[]` order array in the Zustand store (`DEFAULT_WIDGETS`: weather, quote, upcoming-event, deadline-countdown, latest-news, recent-files, todays-meetings, academic-calendar) plus a `hiddenWidgets` toggle list — users can customize which widgets show via a "Customize" affordance.
- Layout: a hero greeting row, a horizontal quick-stat card row, then a 2-column (main content + right-rail widgets) layout collapsing to single-column below `lg:`.
- Analytics dashboard (`analytics.tsx`) follows a similar stat-row-then-chart-grid pattern using Recharts components (`ResponsiveContainer`-wrapped, confirmed to resize correctly at all breakpoints).

## 14. Navigation

- Primary navigation is **not URL-based** — it's a single-page app driven entirely by the Zustand `view`/`navigate()` state (see `SYSTEM_ARCHITECTURE.md`). There is no `next/link`-based routing between app views.
- `NAV_ITEMS` (in `src/lib/constants.ts`) defines the full set of possible nav entries, each tagged with a `group` (`overview | content | workspace | insights`) used to section the sidebar.
- Items are filtered per-render by `canAccess(role, item.id)` (`src/lib/store.ts`) — a role only ever sees nav entries it's permitted to view (see `PERMISSIONS.md`).
- A user can additionally "favourite" nav items (`favourites: string[]` in the store) to pin them above the grouped list.

## 15. Sidebar

- Persistent on `md:` and above (`sticky top-0`), collapses to a slide-in overlay drawer below `md:`, toggled by a hamburger button in the in-app header (`aria-label="Open menu"` — added specifically because it was previously unlabeled and unreachable by accessible name, per the responsive-audit fix).
- **Two portal-specific sidebars now exist** (see `SYSTEM_ARCHITECTURE.md` §11 for the full breakdown): `src/components/portals/user-portal/sidebar.tsx` (Student/Supervisor — logo → Favourites group → primary role-curated nav → collapsible "More" group with the rest → user account footer) and `src/components/portals/admin-portal/sidebar.tsx` (Admin — a flatter, denser management-console list, no favourites/grouping). Both reuse the same design tokens and share `src/components/portals/shared/` (logo button, account-footer dropdown, theme toggle, notification bell) rather than duplicating that chrome.
- A separate, visually distinct mobile hamburger/menu exists on the **public marketing pages** (`marketing-shell.tsx`, `aria-label="Toggle menu"`) — do not confuse the two; they are different components for different (unauthenticated vs. authenticated) contexts.

## 16. Motion Guidelines

See `PROJECTFLOW_RULES.md` §12 for the full timing table (page transitions, card hover, button press, modal open/close, toast, skeleton shimmer, progress fill). Framer Motion (`motion.div` + `initial`/`animate`/`transition`) is the sole animation library in use — reuse the existing timing conventions rather than inventing new ones per component.

## 17. Accessibility Rules

- Every icon-only button requires `aria-label` (repeated here deliberately — see `PROJECTFLOW_RULES.md` §4 and §10 for why this is emphasized so heavily: it has been the single most recurring defect class found across this project's audit history).
- Status must never be color-only — pair every colored status indicator with a text label (the `StatusPill` pattern in §1.3).
- Use Radix-based primitives (which ship correct ARIA roles/keyboard handling out of the box) rather than custom-built interactive elements wherever an equivalent primitive already exists in `src/components/ui/`.
- Maintain visible focus rings — the shadcn primitives already ship `focus-visible:ring-[3px]`-style treatments; don't strip them when customizing a component's className.
