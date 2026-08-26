# ProjectFlow — Final Report Assembly Guide

> A guide for assembling the university Final Year Project written report from the `docs/` set. This maps each report chapter to the `docs/` file(s) that already contain accurate, verified source material — so writing the report is a matter of adapting existing, fact-checked documentation into report prose, not starting from a blank page or re-deriving facts about the system from scratch.
>
> **Read this alongside `MASTER_INDEX.md`** (the full documentation index) and **`UML_INDEX.md`** (the diagram index). This guide is the "how it all comes together for submission" layer on top of both.

## ⚠️ Before You Start: One Critical Correction Needed

`scripts/generate-proposal.js` (the script behind the Dashboard's "Proposal" download button) generates a document describing a **pre-implementation concept** — Firebase Authentication, Firebase Firestore/Storage, MySQL, a separate React.js + Node.js/Express.js backend, Bootstrap 5, and Vercel deployment. **None of this matches what was actually built.** The real system uses custom scrypt-hashed authentication, SQLite via Prisma, a single Next.js 16 full-stack application, Tailwind CSS v4 + shadcn/ui, and a self-hosted (not serverless) deployment model.

**Do not use the output of that generator as source material for the final report's Chapters 1–7 (Introduction, Literature Review, Proposed Solution, Requirements, Methodology, Architecture, Technology Stack)** — use the corresponding `docs/` files instead, per the mapping below. This was flagged in detail in `SRS.md`'s opening note; it is repeated here because it's the single most important thing to get right before writing starts, to avoid submitting a report that contradicts the actual working system.

## Chapter-by-Chapter Mapping

A typical RUPP FYP final report structure, mapped to source material. Adjust chapter numbers/titles to your department's actual template — the mapping of *content* is what matters.

### Chapter 1: Introduction
- **Background**: `PROJECTFLOW_CONTEXT.md` §1–2 (Project Overview, Vision) — the "RUPP's FYP process is fragmented" narrative is accurate and reusable as-is; it describes the real-world problem, independent of implementation technology.
- **Problem Statement**: `SRS.md` §1 (verbatim-usable).
- **Objectives**: `SRS.md` §2 (verbatim-usable, each already traced to the delivering implementation).
- **Scope**: `SRS.md` §3 (in-scope / out-of-scope / limitations — all three subsections are report-ready).
- **Significance of the Study**: not yet written as a standalone section anywhere in `docs/` — draft this fresh, but ground it in `PROJECTFLOW_CONTEXT.md`'s Vision/Mission/Goals rather than inventing new claims.

### Chapter 2: Literature Review
- Not covered by any `docs/` file (this is genuinely new writing — comparison with Moodle, Google Classroom, Trello, Notion, GitHub Projects, etc. requires external research, not implementation facts).
- **Caution**: the existing `scripts/generate-proposal.js` output has a full literature review chapter already drafted — it can likely be reused for the *comparison-with-other-platforms* content (that content doesn't depend on ProjectFlow's own tech stack), but re-check its "How RUPP ProjectFlow Differs" comparison table against `FEATURE_MATRIX.md` before reusing it, since some claimed differentiators there (e.g. "Free / self-hosted... Firebase + Vercel") reference the incorrect stack and need updating to the real one (SQLite, self-hosted Node/Bun).

### Chapter 3: Requirements Analysis
- **Functional Requirements**: `SRS.md` §4 (20 requirements, each traced to a real API route).
- **Non-Functional Requirements**: `SRS.md` §5 (15 requirements, each marked Met / Partially Met / honest limitation — do not soften these markings when writing the report; a grader checking the live system against an overstated NFR is a worse outcome than an honestly-scoped one).
- **User Stories**: `SRS.md` §6 (grouped by Student/Supervisor/Administrator/Cross-Role).
- **Use Case Diagram**: `UML_DIAGRAMS.md` §1 / `UML_INDEX.md` row 1.

### Chapter 4: System Design
- **System Architecture Overview**: `SYSTEM_ARCHITECTURE.md` §1 (high-level diagram) and §2–3 (frontend/backend architecture).
- **Database Design**: `DATABASE_GUIDE.md` in full (schema philosophy, ER diagram, model reference, CRUD matrix) — this is a complete, ready-to-adapt "Database Design" section.
- **All UML Diagrams**: `UML_DIAGRAMS.md` in full, ordered per `UML_INDEX.md`'s "Recommended Figure Numbering" section.
- **Design System / UI Design**: `DESIGN_SYSTEM.md` (color palette, typography, component conventions) — useful if the report requires a UI/UX design section.

### Chapter 5: Methodology
- Not directly covered by any single `docs/` file as a report-ready narrative, but the real development process is documented as a sequence of dated, task-based passes in `worklog.md` (initial build-out → feature completion → production-readiness audit → QA sweep → responsive audit → pre-defense review) — this is genuine evidence of an iterative development methodology and should be cited/summarized rather than replaced with a generic Agile/Scrum description that doesn't reflect what actually happened.
- **Testing methodology specifically**: `TESTING_GUIDE.md` (module-by-module manual test plan) and `UI_CHECKLIST.md` (the reusable QA checklist) — both describe the actual verification approach used (manual/agent-driven click-through against demo accounts, since no automated test suite exists — see `KNOWN_ISSUES.md` item 16 — state this honestly rather than claiming a testing framework that isn't there).

### Chapter 6: Implementation
- **Technology Stack**: `PROJECTFLOW_CONTEXT.md` §10 (the real stack table) and `DECISIONS.md` (the *why* behind each choice — directly reusable as an "implementation decisions" subsection).
- **API Implementation**: `API_GUIDE.md` (every endpoint, its validation, and its real behavior) — can be condensed into a summary table for the report body with the full detail referenced as an appendix.
- **Security Implementation**: `SECURITY.md` (authentication, password handling, validation, XSS/SQLi/CSRF posture) — written specifically to be honest and report-appropriate already.
- **Folder Structure**: `PROJECTFLOW_CONTEXT.md` §12 and `README.md`.

### Chapter 7: Testing & Results
- `TESTING_GUIDE.md` for the test plan itself.
- `worklog.md`'s four audit-pass entries (production-readiness-audit, qa-mode-full-sweep, responsive-audit, pre-defense-final-review) for **actual results** — these document real bugs found and fixed, not a hypothetical test report. This is stronger evidence for a report than a generic "all tests passed" claim would be, and is fully traceable to real commits/changes.
- Quantify what was actually verified: 135 automated responsive-overflow checks across 4 breakpoints × 3 roles (zero failures), full click-through of every page/button/modal for all 3 roles (zero console errors after fixes), a verified end-to-end student→supervisor submission flow.

### Chapter 8: Conclusion & Future Work
- **Conclusion**: `SRS.md` §8 (report-ready as written).
- **Future Work**: `FUTURE_SCOPE.md` in full (near/mid/long-horizon, already organized for exactly this purpose) plus `PROJECTFLOW_ROADMAP.md`'s "Next Priorities" for the most immediate items.
- **Known Limitations** (often a required or expected subsection): `KNOWN_ISSUES.md` in full — do not omit this section or soften it; a report that honestly states "no server-verified session exists" is stronger academically than one that is silent on a limitation a grader may find independently by testing the live system.

### References
- Not covered by any `docs/` file (external citations for literature review sources, framework documentation, etc. are genuinely new research/formatting work).

### Appendices (suggested)
- Full `API_GUIDE.md` (if the body only has a summary table).
- Full `DATABASE_GUIDE.md` schema reference.
- `DEMO_SCRIPT.md` as an appendix describing the live demonstration walkthrough performed for examiners.
- `CONTRIBUTING.md` / `PROJECTFLOW_RULES.md` if the department expects a "development standards" appendix.

## Figures Checklist

Cross-reference `UML_INDEX.md`'s table for the full list with suggested chapter placement. Minimum recommended set for a System Design chapter: Use Case, one Sequence diagram (Submit/Review — it's the system's clearest cross-role story), Class or ER diagram (pick one as primary, the other as a secondary/appendix figure), Deployment, and at least one State diagram (Submission — it has the clearest business meaning).

## Writing Checklist Before Submission

- [ ] No chapter describes Firebase, MySQL, Bootstrap, a separate Express backend, or Vercel deployment as if they were used — verify against `DECISIONS.md`'s explicit "not used" sections if in doubt.
- [ ] Every functional/non-functional requirement claimed as "met" in the report is actually marked ✅/Met in `SRS.md` §4–5 — don't upgrade a "partially met" to "met" for report polish.
- [ ] The Known Limitations / Future Work section is present and matches `KNOWN_ISSUES.md` / `FUTURE_SCOPE.md` — don't omit the no-server-session gap, since it's the system's most significant and most honestly-documented limitation.
- [ ] All diagrams are sourced from `UML_DIAGRAMS.md` (or its canonical source per `UML_INDEX.md`'s consistency rule), not redrawn from memory in a way that could drift from the real schema/architecture.
- [ ] The report's stated completion percentage and readiness score, if included, match `PROJECTFLOW_ROADMAP.md` (currently ~92% / 9/10) — update both the report and that file together if either figure changes before submission.
- [ ] `scripts/generate-proposal.js` has either been corrected to match the real stack, or its output is explicitly not used as source material anywhere in the final report (see the critical correction note at the top of this guide).

## Keeping This Guide Accurate

If a new `docs/` file is added, or an existing one is renamed/restructured, update the mapping table above in the same change — this guide is only useful if its file references stay correct, per the same synchronization principle that governs the rest of `docs/` (`PROJECTFLOW_RULES.md` §15).
