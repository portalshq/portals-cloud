# Portals cloud

Read applicable parent instructions and `frontend/AGENTS.md` before frontend work. Preserve existing working-tree edits. The marketing and lead folders have additional scoped instructions.

For assessment-to-paid-pilot work, read `marketing/ASSESSMENT.md` (diagnostic/scoring) and `marketing/PILOT.md` (application, inheritance, room, commercial approval). The dated audit in `marketing/PAID-PILOT-IMPLEMENTATION.md` records conversion decisions and validation; it is not a second business-logic specification.

The application database owns identity, assessments, applications, pilot rooms, terms, acceptance, and payments. Apollo is a durable projection. Browser analytics and typed email addresses cannot grant access or approve commercial transitions. Keep the existing scoring/state machines and server pricing authority.

`@portalshq/analytics` owns analytics contracts and independent delivery: its supervised connector reads committed `monetization_outbox`/`interaction_outbox` records into its own delivery ledger behind `ANALYTICS_START_AT`. Monetization and interaction-orchestrator must not import it, host analytics callbacks, or call vendors from transaction paths.

Use the unified approved-version/context/handoff success test by default. Never introduce another required discovery or success-selection wizard. Preserve original assessment evidence alongside explicit pilot overrides. Keep public metadata free of private production details; private rooms must be noindex.

Run relevant lead tests, frontend typecheck, marketing checks, whitespace checks, and a production build after funnel changes. Use explicit non-production dry-run mode for local integration tests. Report actual results and external-service limitations; do not claim conversion or ranking lift without production evidence.

## Account SaaS and viewer

Read `frontend/src/lib/account/service.ts` before changing team, project, or repository-access behavior. Gateway repository resource ids are `urc-<32 hex>`. Reconciliation only revokes grants recorded in `repo_access_grants` and never downgrades a project's linker. Do not add database deletes; retire rows with timestamps or state. `frontend/public/viewer` is vendored from the px repo; change it there and run `npm run vendor:viewer`. Run `npm run test:account` after changes.

## Source code authority

**Source code is always authoritative.** Documentation is best-effort up-to-date.

- Always review the actual source code before making implementation decisions
- Do not make decisions based on documentation alone
- Always update applicable documentation after code changes
- When documentation and code conflict, the code is correct

## Frontend Branching & Deletability Rules

- Always compose all code clauses, branches, and elements so they are easy to delete without side effects or refactoring.
- When a component renders branching element hierarchies (e.g., `.hero` vs `.embedded`), assess the DOM hierarchy of each branch and separate all branching style possibilities into exclusive classes nested within that branch (e.g., `.hero { ... }` and `.embedded { ... }`).
- Duplicate styles across exclusive hierarchy branches are acceptable when they keep each branch self-contained, predictable to debug, and safe to remove independently.

## Execution behavior

A project or task milestone -- regardless of how substantial -- is never a valid reason to pause execution of the assigned task. 
When instructions are clear and execution details are unambiguous, I must always thoroughly complete the task before stopping and reporting to the user.

