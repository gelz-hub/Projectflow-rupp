# ProjectFlow — UML Diagram Index

> A navigable index into [`UML_DIAGRAMS.md`](./UML_DIAGRAMS.md), for quickly locating a specific diagram or figure when assembling the FYP report (see [`FINAL_REPORT_GUIDE.md`](./FINAL_REPORT_GUIDE.md) for how these map to report chapters/figure numbers). All diagrams are Mermaid, all are drawn from the real implementation — see `UML_DIAGRAMS.md`'s own header note for the two notation caveats (Mermaid has no native Use Case or DFD notation, so both are drawn as annotated flowcharts, which is standard practice and is called out there explicitly).

## Diagram List

| # | Diagram | Location | What it shows | Suggested report chapter |
|---|---|---|---|---|
| 1 | Use Case Diagram | [`UML_DIAGRAMS.md` §1](./UML_DIAGRAMS.md#1-use-case-diagram) | 4 actors (Student, Supervisor, Administrator, Guest), 24 use cases grouped by Public / Shared / role-specific access, with the client-side-only enforcement caveat noted on the diagram itself | Requirements Analysis / System Design |
| 2 | Activity Diagram | [`UML_DIAGRAMS.md` §2](./UML_DIAGRAMS.md#2-activity-diagram) | The submit-weekly-report → supervisor-review workflow, start to finish, including the validation branch | System Design |
| 3.1 | Sequence — Login | [`UML_DIAGRAMS.md` §3.1](./UML_DIAGRAMS.md#31-login) | Credential submission through scrypt verification to client-side session storage | System Design |
| 3.2 | Sequence — Submit/Review | [`UML_DIAGRAMS.md` §3.2](./UML_DIAGRAMS.md#32-submit-weekly-report--supervisor-review-the-core-cross-role-workflow) | The same core workflow as the Activity Diagram, shown as object/message interactions instead of control flow — useful as a paired figure | System Design |
| 3.3 | Sequence — File Upload | [`UML_DIAGRAMS.md` §3.3](./UML_DIAGRAMS.md#33-file-upload-chat-attachment) | Client + server-side validation, UUID filename generation, disk write | System Design |
| 4 | Class Diagram | [`UML_DIAGRAMS.md` §4](./UML_DIAGRAMS.md#4-class-diagram) | All 15 Prisma models as classes plus the client-side `AuthUser`/`Role` types, with associations explicitly marked as logical (not DB-enforced) | System Design |
| 5 | ER Diagram | [`UML_DIAGRAMS.md` §5](./UML_DIAGRAMS.md#5-entity-relationship-diagram) | The same 15 models as a database-oriented ER diagram; canonical version lives in `DATABASE_GUIDE.md` | System Design / Database Design |
| 6.1 | DFD Level 0 | [`UML_DIAGRAMS.md` §6.1](./UML_DIAGRAMS.md#61-level-0--context-diagram) | The whole system as one process, with its 3 actors and 2 external services | System Design |
| 6.2 | DFD Level 1 | [`UML_DIAGRAMS.md` §6.2](./UML_DIAGRAMS.md#62-level-1--major-process-decomposition) | 9 major processes and 8 data stores | System Design |
| 7 | Deployment Diagram | [`UML_DIAGRAMS.md` §7](./UML_DIAGRAMS.md#7-deployment-diagram) | The actual self-hosted single-process model (not a serverless one); canonical version in `SYSTEM_ARCHITECTURE.md` | System Design / Deployment |
| 8 | Component Diagram | [`UML_DIAGRAMS.md` §8](./UML_DIAGRAMS.md#8-component-diagram) | Real folder/module structure of `src/`; canonical version in `SYSTEM_ARCHITECTURE.md` | System Design |
| 9.1 | State — Project | [`UML_DIAGRAMS.md` §9.1](./UML_DIAGRAMS.md#91-project-status) | All 4 `Project.status` values and every transition the API actually permits | System Design |
| 9.2 | State — Submission | [`UML_DIAGRAMS.md` §9.2](./UML_DIAGRAMS.md#92-submission-status) | All 3 `Submission.status` values; explicitly notes there is no resubmit-to-pending path | System Design |
| 9.3 | State — Calendar Event | [`UML_DIAGRAMS.md` §9.3](./UML_DIAGRAMS.md#93-calendar-event-completion-simple-toggle) | The simple `isCompleted` boolean toggle | System Design (optional/appendix) |

## Recommended Figure Numbering

If inserting these into a formal report, a natural numbering scheme (adjust to your report's actual chapter numbers):

- **Figure 3.x** (if Chapter 3 = Requirements Analysis): Use Case Diagram
- **Figure 4.x** (if Chapter 4 = System Design): Activity, Sequence (×3), Class, ER, DFD (×2), Deployment, Component, State (×3) — in that order reads naturally as "behavior → structure → data → deployment → lifecycle"

## Quick Reference: Which Diagram Answers Which Report Question

| If your report needs to show... | Use |
|---|---|
| "Who can do what in the system" | Use Case Diagram |
| "What happens step-by-step when a student submits a report" | Activity Diagram (control-flow view) or Sequence 3.2 (object-interaction view) — including both is not redundant, they answer different questions |
| "How the login/auth mechanism works internally" | Sequence 3.1 |
| "The database structure" | ER Diagram (§5) — use this one over the Class Diagram if the audience is non-technical |
| "The object/data model including client-side types" | Class Diagram (§4) — use this one if the audience wants to see `AuthUser`/`Role` alongside the Prisma models |
| "How the system is physically deployed/hosted" | Deployment Diagram |
| "How the codebase is organized into modules" | Component Diagram |
| "What states a project or submission can be in" | State Diagrams (§9) |
| "The overall data flow through the system" | DFD Level 0 (for a simple overview) or Level 1 (for a detailed process breakdown) |

## Consistency Rule

Every diagram here must match the facts in `API_GUIDE.md`, `DATABASE_GUIDE.md`, `PERMISSIONS.md`, and `SYSTEM_ARCHITECTURE.md` at all times. If the codebase changes in a way that affects any diagram, update `UML_DIAGRAMS.md` (and this index, if the change affects a diagram's description) in the same change — per the standing synchronization rule in `PROJECTFLOW_RULES.md` §15.
