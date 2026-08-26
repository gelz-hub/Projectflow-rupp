# ProjectFlow — Documentation Audit Report

**Audit date**: this pass, immediately following the creation of the full `docs/` set.
**Scope**: all 20 files in `docs/`, plus root `README.md` and `CHANGELOG.md`, cross-checked against the current codebase (`prisma/schema.prisma`, `src/app/api/**`, `src/lib/store.ts`, `src/lib/constants.ts`, `package.json`, and the actual file tree).
**Method**: every quantitative claim (file counts, model counts, route counts, role/view lists) was re-verified against the live codebase with direct greps/reads, not re-derived from memory of when each document was written. Cross-document claims (completion %, readiness score, version number, dependency status) were diffed against each other for contradiction. Every doc was scanned for stale cross-references and content that duplicates another doc verbatim.

## Summary

| Category | Result |
|---|---|
| Contradictions between documents | **1 found, fixed** (stale cross-reference) |
| Duplicated information | **3 found, fixed** (Roadmap ↔ Known Issues, Roadmap ↔ Future Scope, stale pointer) |
| Outdated architecture claims | **0 found** |
| References to removed features | **0 found** |
| Incorrect API descriptions | **0 found** |
| Incorrect database descriptions | **0 found** |
| Inconsistent terminology | **0 found** (Faculties/Departments naming already consistently cross-referenced) |
| Incorrect quantitative claims | **1 found, fixed** (UI primitive count) |

**Total issues found: 5. Total issues fixed: 5.**

---

## Findings & Fixes

### 1. Incorrect quantitative claim: UI primitive count (45 → 48)

**Severity**: Factual error.
**Where found**: `PROJECTFLOW_CONTEXT.md` (2 occurrences), `SYSTEM_ARCHITECTURE.md` (2 occurrences — one in a Mermaid diagram label, one in the component diagram).
**Root cause**: the original research pass that gathered facts for these documents reported "45 shadcn primitives" in its prose summary, but its own file listing in the same report actually enumerated 48 filenames. The miscount in the summary sentence was carried into the documents rather than the (correct) file listing being recounted.
**Verification**: `ls src/components/ui/*.tsx | wc -l` → **48** (confirmed by direct listing, not the prior summary).
**Fix applied**: all 4 occurrences updated from "45" to "48" in `PROJECTFLOW_CONTEXT.md` and `SYSTEM_ARCHITECTURE.md`.

### 2. Duplicated information: Technical Debt & Known Issues (Roadmap ↔ Known Issues)

**Severity**: Maintenance risk (two documents that must be kept in sync by hand, with no cross-reference forcing that).
**Where found**: `PROJECTFLOW_ROADMAP.md`'s "Technical Debt" (7 items) and "Known Issues" (3 items) sections repeated — near-verbatim in several cases — content that also exists in the standalone `KNOWN_ISSUES.md` (which was written afterward specifically to be the canonical, consolidated list).
**Risk if left unfixed**: a future fix to one of these issues would need to be found and removed from *two* places; missing one would leave a resolved issue still listed as open in whichever document wasn't updated — the exact "documentation drifts from the codebase" failure mode this audit exists to prevent.
**Fix applied**: `PROJECTFLOW_ROADMAP.md`'s two sections collapsed into a single "Technical Debt & Known Issues" section containing only the 2 highest-priority items (kept because the roadmap's own "Next Priorities" section depends on them) plus an explicit pointer to `KNOWN_ISSUES.md` as the canonical full list. No information was lost — the full detail remains in `KNOWN_ISSUES.md`, which was already the more complete and more recently-written version of this content.

### 3. Duplicated information: Future Enhancements (Roadmap ↔ Future Scope)

**Severity**: Maintenance risk, same class as Finding 2.
**Where found**: `PROJECTFLOW_ROADMAP.md`'s "Future Enhancements" section (4 items) substantially overlapped with `FUTURE_SCOPE.md`'s much more complete near/mid/long-horizon list (17 items), which was written afterward as the canonical version of this content.
**Fix applied**: `PROJECTFLOW_ROADMAP.md`'s section replaced with a pointer to `FUTURE_SCOPE.md`. The Roadmap's separate "Next Priorities" section (a short, ranked, roadmap-specific top-5) was left as-is — it serves a distinct purpose (immediate priority order for roadmap tracking) from `FUTURE_SCOPE.md`'s categorized horizon breakdown, and the overlap between the two is small enough not to constitute the same drift risk as Findings 2–3.

### 4. Stale/incomplete cross-reference: Security Architecture

**Severity**: Contradiction-adjacent — not a factual error, but a cross-reference that pointed to the wrong document after the documentation set grew.
**Where found**: `SYSTEM_ARCHITECTURE.md` §10 ("Security Architecture") said "Summarized here; full detail and rationale in `PROJECTFLOW_RULES.md` §11" — but `PROJECTFLOW_RULES.md` §11 is itself only a short rules-level summary, not full detail. The actual full detail lives in the standalone `SECURITY.md`, which did not exist yet when that cross-reference was originally written.
**Fix applied**: `SYSTEM_ARCHITECTURE.md` §10 now points to `SECURITY.md` as the primary full-detail reference (with `PROJECTFLOW_RULES.md` §11 kept as a secondary "corresponding development rules" mention). `PROJECTFLOW_RULES.md` §11 also updated with its own pointer to `SECURITY.md`, so the cross-reference is now correct in both directions.

### 5. Minor: Release Checklist lacked a pointer to the fuller checklists

**Severity**: Cosmetic (not a contradiction or duplication — the content itself was accurate and non-overlapping, just under-cross-referenced).
**Where found**: `PROJECTFLOW_ROADMAP.md`'s "Release Checklist" is a short, accurate, top-level gate, but didn't point a reader toward the much more comprehensive `UI_CHECKLIST.md`/`TESTING_GUIDE.md` for the full per-module verification process.
**Fix applied**: added a one-line pointer at the top of that section. No content was removed — this checklist correctly remains a distinct, concise "quick gate" rather than being merged into the larger documents.

---

## Areas Specifically Re-Verified and Found Correct (no fix needed)

To document the audit's actual coverage, not just its findings:

- **API route inventory**: all 31 `route.ts` files under `src/app/api/**` were re-listed via direct filesystem search and cross-checked against every `### ` heading in `API_GUIDE.md` — full 1:1 coverage confirmed, including every HTTP method exported per file.
- **Database schema**: `prisma/schema.prisma` was re-read in full and diffed against `DATABASE_GUIDE.md`'s ER diagram and model reference table — exact match, including field types, defaults, and enum-in-comment values. Model count re-verified at exactly 15.
- **Password omission**: re-confirmed `omit: { password: true }` is still present on all three routes `SECURITY.md`/`API_GUIDE.md` claim it's on (`users/route.ts`, `users/[id]/route.ts`, `departments/[id]/route.ts`).
- **Role/view mapping**: `ROLE_VIEWS`, `ViewId` (25 values), and `NAV_ITEMS` (16 entries) in `src/lib/store.ts`/`src/lib/constants.ts` were re-read in full and cross-checked against `PERMISSIONS.md` and `FEATURE_MATRIX.md` — exact match for all three roles.
- **Completion percentage and readiness score**: "~92%" and "9/10" were grep-checked across every document that states them (`MASTER_INDEX.md`, `PROJECTFLOW_CONTEXT.md`, `PROJECTFLOW_ROADMAP.md`, `README.md`) — fully consistent, no contradicting figures found anywhere.
- **Version number**: `package.json`'s `"version": "0.2.0"` matches every reference to it in `CHANGELOG.md`.
- **Dependency status claims** (`next-auth` unused, `zod` unused in the API layer, `@tanstack/react-query` unused in favor of `useFetch`, `react-hook-form` inconsistently adopted): re-confirmed all four packages are still present in `package.json` exactly as described, with no code changes since the docs were written that would have wired any of them up.
- **Firebase/MySQL "not used" framing**: every mention of Firebase or MySQL across all 20 documents was reviewed — all consistently frame them as "not used, here is what was used instead and why," with no document implying either is actually integrated.
- **No references to removed features**: specifically checked for any lingering documentation of the "Archive project" / "Export as PDF" project-detail dropdown stubs and the dead `MoreVertical` message-header button — all were removed from the codebase in an earlier pass and confirmed absent from every document (they were never documented as existing features in the first place, since the docs were written after their removal).
- **Git repository status**: one internally-inconsistent early draft sentence (claiming no git history exists) was caught and corrected during this same documentation-writing effort; re-verified in this audit that the corrected, accurate version ("this project does have git history on `main`, with non-conventional commit messages") is the only version now present anywhere in `docs/`.
- **Terminology**: "Faculties" (the nav label) vs. "Departments" (the `ViewId`/Prisma model name) — checked across `PERMISSIONS.md`, `FEATURE_MATRIX.md`, `DATABASE_GUIDE.md`, and `DESIGN_SYSTEM.md`. Every document that uses "Faculties" as a module name clarifies the mapping to "Departments" at first mention — consistent, not a naming inconsistency.
- **Playwright dependency**: confirmed absent from the current `package.json` (it was installed temporarily for QA testing in an earlier session and removed afterward) — matches every document's framing of it as "installed temporarily, then removed," with no document implying it's a permanent dependency.

## Process Note

This audit found real issues — a genuine miscounted fact that had propagated into two documents, and real duplication that would have been a live maintenance hazard — which is the expected and healthy outcome of actually cross-checking documentation against code rather than assuming a freshly-written doc set is automatically self-consistent. All five findings were fixed in this same pass. No issues remain open as of this report.

**Recommendation going forward**: any time a new `docs/` file is added that covers ground an existing file already covers (as happened here with `KNOWN_ISSUES.md`/`FUTURE_SCOPE.md`/`SECURITY.md` superseding earlier summary sections), immediately trim the older document's section down to a pointer in the same change — don't leave both versions to silently diverge, even briefly.
