# Task 4-c — news-gallery-builder

## Scope
Build three views for the UniCollab SPA:
1. `src/components/views/news.tsx` — News hub
2. `src/components/views/news-detail.tsx` — News detail article
3. `src/components/views/gallery.tsx` — University gallery

## Key decisions
- **State router**: Used `useAppStore(s => s.params.id)` to read the current content id and `navigate('news-detail', { id })` / `navigate('news')` for navigation. No URL routing — pure client state.
- **Masonry layout**: Used CSS `columns-*` utilities with `break-inside-avoid mb-4` on children. For news, heights are pulled from a deterministic palette of Tailwind classes (since `coverImage` doesn't carry intrinsic dimensions). For gallery, real aspect ratio is computed from `height / width`.
- **Bookmark + like persistence**: Both stored in `localStorage` under `bookmarks` and `content-likes` keys. A shared `useLocalSet` hook in `news.tsx` is replicated inline in `news-detail.tsx` (single-item toggle pattern) to avoid creating extra files.
- **Tiny markdown renderer**: `renderBody(body)` splits on `\n\n+` and renders `## ` as h2, `### ` as h3, `> ` as blockquote, `- `/`* ` as ul, otherwise `<p>`.
- **Sliding pill indicator**: Used `framer-motion` `layoutId="news-tab-pill"` / `"gallery-tab-pill"` for the active tab pill animation.
- **Lightbox**: shadcn `Dialog` with custom keyboard listener (`ArrowLeft`/`ArrowRight`/`Escape`) attached via `window.addEventListener('keydown', ...)` on mount when open.
- **Comments**: POST to `/api/comments` with `{ contentId, body, authorName: 'Alex Morgan', authorAvatar: <dicebear url> }`. After submit, call `refetch()` to refresh from server.
- **Share buttons**: `navigator.clipboard.writeText` → `toast.success('Link copied!')`. Social buttons just toast `"Shared to X!"` per spec.
- **Image download**: `fetch(url)` → `blob` → object URL → `<a download>` click. Falls back to `window.open` on error.
- **Color palette**: Emerald primary + amber accent, plus per-content-type tinted badges (rose, fuchsia, cyan, orange, pink, slate, lime) — NO indigo/blue used.

## Files written
- `/home/z/my-project/src/components/views/news.tsx` (~480 lines)
- `/home/z/my-project/src/components/views/news-detail.tsx` (~740 lines)
- `/home/z/my-project/src/components/views/gallery.tsx` (~390 lines)

## API usage
- `GET /api/contents?limit=100` — fetch all for tab counts (News hub)
- `GET /api/contents?type=${tab}&limit=100` — filtered list (News hub)
- `GET /api/contents/[id]` — `{ item, comments }` (News detail)
- `GET /api/contents?type=${item.type}&limit=8` — related items (News detail)
- `GET /api/gallery?category=${cat}` — gallery items (Gallery)
- `POST /api/comments` — submit comment (News detail)

## Lint result
- 0 errors, 0 warnings in my three view files.
- 3 pre-existing warnings in other orchestrator files (seed.ts, ui-shared.tsx, use-fetch.ts) — not my scope.

## Dev server
- Compiled successfully: `✓ Compiled` + `GET / 200` after each save.
