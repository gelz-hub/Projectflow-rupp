# ProjectFlow — UI QA Checklist

> A reusable checklist for reviewing any new or changed view before considering it done. Copy the relevant section into a PR description or run through it manually before a demo. Every item reflects a real convention already established in this codebase (see `PROJECTFLOW_RULES.md` and `DESIGN_SYSTEM.md` for the underlying rules) or a real defect class that has actually occurred and been fixed in this project's history — this isn't a generic checklist, it's tuned to ProjectFlow's actual track record.

## Responsive

- [ ] No horizontal scroll at Mobile (~390px), Tablet (~768px), Laptop (~1366px), or Desktop (~1920px). Check via `document.documentElement.scrollWidth > window.innerWidth` or just resize the browser.
- [ ] Multi-column layouts (dashboards, calendar grid, modal field groups) collapse to a single stacked column below `lg:`/`sm:` as appropriate — verify at each breakpoint, not just the two extremes.
- [ ] Any row of controls that could overflow (tab lists, kanban columns, filter chips) is wrapped in `overflow-x-auto` and scrolls horizontally rather than forcing page-level scroll.
- [ ] The mobile sidebar hamburger opens/closes correctly and doesn't overlap page content when open.
- [ ] Modals/dialogs fit within the mobile viewport without clipped content or an unreachable footer/action button.
- [ ] No overlapping buttons or cards at any breakpoint — actually resize the window and look, don't just trust that flexbox/grid "should" handle it.

## Loading States

- [ ] Every view that fetches data shows a skeleton/shimmer placeholder matching the eventual layout (not a generic spinner) while `loading` is true — this is the established pattern in `dashboard.tsx`, `projects.tsx`, etc.
- [ ] Loading state doesn't cause a layout shift once real data arrives (skeleton dimensions should roughly match real content dimensions).
- [ ] Buttons that trigger an async action (save, submit, delete) show a loading spinner + disabled state while in flight (e.g. `Loader2` + "Saving…"/"Creating…" text, per `ProjectFormDialog`) — never let a user double-click a submit button into firing twice.

## Error States

- [ ] Every `fetch` call checks `res.ok` before treating the request as successful — a failed request must never show a success toast (this was a real, fixed bug in the Calendar view).
- [ ] Every mutating action shows a `sonner` toast on failure with a clear message (`toast.error(...)`) — no silent failures.
- [ ] A view whose primary data fetch fails (404, network error) shows a real error/empty state (see `EmptyState` in `ui-shared.tsx`) with a way back (e.g. "Back to projects"), not a blank page or a stuck spinner.
- [ ] Client-side form validation errors render inline next to the offending field (`text-xs text-destructive` + `aria-invalid`), not just as a toast.

## Empty States

- [ ] Every list/grid view has a real empty state (icon + title + description + an actionable button where relevant) for when the underlying data is genuinely empty — not a blank area or a broken-looking layout.
- [ ] A feature that isn't actually implemented yet shows an honest "coming in a future update" empty state (see Project Detail's Discussion/Files tabs) — never fake data and never a button that fires a fake success toast for something that didn't happen.
- [ ] Search/filter empty results ("no matches found") are distinguished from "no data exists at all" where the distinction matters to the user.

## Validation

- [ ] Every required field is validated both client-side (before the request is sent) and server-side (in the API route) — client-only validation is not sufficient, since the API can be called directly.
- [ ] Foreign-key-shaped inputs (a `supervisorId`, `departmentId`, `contentId` the client sends) are existence-checked server-side before use, not trusted blindly — see `API_GUIDE.md` for which routes already do this.
- [ ] Numeric ranges (e.g. `progress` 0–100) and enum-shaped strings (e.g. `status`) are validated against their actual allowed set server-side, not just typed as a string.
- [ ] File uploads are checked against the extension allowlist and size cap on both the client (fast feedback) and the server (real enforcement).

## Accessibility

- [ ] **Every icon-only button (`size="icon"`, no visible text) has an `aria-label`.** This is the single most common defect class found across this project's audit history — check it explicitly, every time.
- [ ] Interactive elements are real buttons/links (or Radix primitives), not `<div onClick>`.
- [ ] Focus states are visible and not stripped from shadcn primitives.
- [ ] Status is never communicated by color alone — pair every colored status indicator with a text label (the `StatusPill` pattern).
- [ ] Keyboard navigation works for anything mouse-clickable (tab order sensible, Enter/Space activate custom clickable elements).

## Performance

- [ ] New list-fetching code uses a `where` filter or a `limit`/`take` cap rather than loading an entire table — don't add a new unfiltered `findMany()` to the existing three known offenders (`analytics`, `users/[id]`, `conversations`).
- [ ] No obviously redundant re-fetching (e.g. re-fetching the same data on every keystroke instead of debouncing, or fetching in a loop).
- [ ] Animations use the established Framer Motion timing conventions (see `DESIGN_SYSTEM.md` §16) rather than something janky/ad hoc that blocks the main thread.
- [ ] Images use `SmartImage` (skeleton-while-loading, lazy-loaded) rather than a bare `<img>` for anything above the fold in a list.

## Security

- [ ] `password` is never included in any API response touching `User` — verify `omit: { password: true }` is present on any new/changed query.
- [ ] No new route trusts a client-supplied display field for something the server can derive from a verified relation (e.g., don't take a `supervisorName` string from the request body if a verified `supervisorId` is also present — resolve it server-side).
- [ ] New file-handling code never uses the client's original filename for storage — always a server-generated name.
- [ ] Be aware: no route in this app currently checks the caller's role or identity server-side. Don't build a feature whose safety depends on that check existing — either add it for that specific feature or flag the gap explicitly in `PROJECTFLOW_ROADMAP.md`.

## Cross-Browser Compatibility

- [ ] Verify in at least Chromium-based (Chrome/Edge) and Firefox — this project's automated QA passes have used headless Chromium exclusively, so Firefox/Safari-specific CSS quirks (flexbox gap, backdrop-filter support for the "liquid glass" effects, `oklch()` color function support) have not been independently verified.
- [ ] Check the `.liquid-glass*` backdrop-blur effects degrade gracefully (not invisible/broken) in a browser without full `backdrop-filter` support.
- [ ] Confirm date/time `<input type="date">`/`<input type="time">` pickers render usably — native picker UI varies significantly by browser.

## UI Consistency

- [ ] New status indicators reuse `StatusPill`'s existing color mapping rather than inventing new colors for the same semantic states.
- [ ] New shared UI (avatar stacks, progress rings, empty states) is added to `ui-shared.tsx` and reused, not copy-pasted into multiple view files (see the `parseJson`/`AvatarStack` deduplication precedent in `worklog.md`).
- [ ] New buttons/cards/forms use the existing shadcn primitives and spacing/radius scale (`DESIGN_SYSTEM.md`) rather than one-off custom styling.
- [ ] Toast copy follows the existing tone (short, past-tense confirmation: "Project created", "Meeting scheduled") rather than inventing a new voice.
- [ ] Marketing pages (`saas-*` classes) and authenticated app views (OKLCH theme classes) are not mixed within the same view.
