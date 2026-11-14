# Handover — work in progress

## Current feature

`features/giving-rounds/` adds a read-only overview at `/en/giving` and `/nl/giving`, linked from the starter home. It reuses existing brand components without changing design tokens. Both locales include draft rules marked for team review. The deterministic local demo has 20 generated voters, five proposals, EUR 100,000 simulated funding and no ballots.

## Data integration

Round catalogue reads use a provider interface with fixture and server-side API implementations. Existing configuration selects the catalogue (`OC_DATA_SOURCE`); no new environment variables or dependencies. API endpoint: `GET /v1/giving-rounds`, including company/status filters and pagination metadata. The initial screen displays the first 20 catalogue entries only; pagination UI is future work.

Missing sandbox capabilities: creating proposals, registering eligible voters, saving ballots, closing a custom round and publishing its computed allocation. The sandbox does not store POST results. Generated demo preconditions are intentionally local and remain separate from the remote catalogue. Future mutable state must use local emulators through providers.

## Limits and next steps

Foundation only: no proposal submission, voting, authorisation, audit, allocation or publication yet. No student test has been performed by this implementation. The current screen is not an acceptance-complete product. See `docs/project/PLAN.md` for branches, milestones, provisional rules and remaining criteria. Confirm the frozen acceptance sheet with the course team.

All new English/Dutch copy is a first pass for team review; voting and privacy choices are proposals. Firebase remains emulator-only, Stripe remains test-only and no wallet integration has been added.

## Validation of foundation increment

- ESLint, TypeScript, Vitest (23 tests across five files) and production build passed.
- Brand-check: existing Card/Badge/link-button styles reused, no token/component edits, no hardcoded colours/fonts or dark mode. Translation keys match across English and Dutch; copy is marked for review.
- No dependencies or environment variables were added; no secret files changed.
- Browser layout and interactive accessibility have not been visually checked in this environment.
- Validation used the installed Node 26.13.1. The repository still requires Node 24; repeat handover checks with the course runtime before submission.
- SWC could not materialize its native cache under the sandbox account; the approved production build outside the sandbox passed without source/config workarounds.
