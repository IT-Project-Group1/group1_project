# Employee-driven giving: development plan

Source: Employee-driven giving.pdf (27 pages), supplied by the team. Its acceptance sheet is draft v0.1; check the frozen course sheet before treating criteria as final. OLAT governs formal deadlines.

## Milestones

| Milestone | Course date | Deliverable | Branches |
| --- | --- | --- | --- |
| M1 | 8–22 October 2026 | Needs analysis, questionnaire, initial rules | docs/needs-analysis |
| M2 | 5 November 2026 | Proposal and one-page rules mapped to criteria | docs/round-design |
| M3 | 3 December 2026 | Proposal, three voters, count and result in under five minutes; consent plan | feat/round-foundation, feat/project-proposals, feat/voting, feat/results-allocation |
| M4 | 7 January 2027 | Student test, improvements, silent rehearsal within eight minutes | feat/access-control, feat/audience-reports, docs/student-testing, fix/demo-readiness |
| M5 | 14 January–4 February 2027 | Cold demo, final report and artifact access | docs/final-handover |

Presentation materials: 13 January 2027 noon. Final report and artifact: 4 February 2027 noon. Keep the demo reachable through closeout, with an offline fallback independent of sandbox availability.

## Branch workflow

Keep main working. One focused feature branch includes its provider, tests, translations and documentation. Start dependent branches from updated main after the earlier feature is reviewed and merged. Do not automatically merge or publish unfinished milestones. No PRs into OpenCharities-owned repositories.

## Current increment

feat/round-foundation: read-only overview at /en/giving and /nl/giving, draft rules, deterministic generated preconditions, fixture/API round catalogue and provider tests. No ballot has been cast and no end-to-end acceptance criterion is claimed complete.

Next: proposal submission and local emulator state. Follow with voting, counting, allocation and publication. Role checks must enforce writes at the data boundary; hiding buttons is insufficient. The starter Firestore rules permit all writes and must be replaced before claims of safe access.

## Proposed rules — team review required

- Eligible demo participants may propose; the organiser reviews before shortlisting.
- User-created student accounts without a registration cap and up to three organisers on local emulators; one immutable ballot per student account per voting round. No generated application accounts.
- Organisers select single-choice, multiple-selection (approval), or complete-ranking voting per round. The user accepted Borda N-to-one scoring for rankings and one point per selected project for the other methods. Rules/project snapshots lock when voting starts. The old quadratic sandbox example is not used.
- Secret ballot: no public voter-to-choice links. Private eligibility records must be kept separate from public audit data.
- The user accepted proportional distribution of the simulated EUR 100,000 budget by project points. Integer-cent largest remainders reconcile the budget; equal remainders use stable project-ID ordering. Requested amounts are not allocation caps. With zero ballots, all funds remain unallocated.
- Consent-based student usability tests, minimal collection, anonymised findings. Do not send real student data to the sandbox. Publish participant count, consent process, collected data and a design change.

## Acceptance coverage still to implement

T4-M1: simulated allocation view and production-configuration refusal where applicable.
T4-M2: counted votes, reconciled totals and ballot privacy.
T4-M3: submit a proposal, cast three votes, close and publish the winning allocation.
T4-S1: proposer, voter and organiser reports.
T4-S2: duplicate/over-limit refusal with unchanged state.
T4-S3: public results and authorised proposing, voting and closing.
T4-S4: real-student test summary. Research and student testing require the team to perform them; generated evidence is not acceptable.

## Proposal increment

Branch: feat/project-proposals, based on foundation commit bcd277b. Includes an emulator-backed form, local anonymous sessions, submitted/pending proposal list, strict decimal amount parsing, fixture/reference provider and collection-scoped Firestore validation rules. Existing seed projects remain visible without the emulator. New requests are pending, not auto-approved.

Java 21 has now been installed. Live local REST smoke checks passed for anonymous sign-in, proposal save and subsequent read, unsigned/over-limit write denial, and denied update/delete. Removed a Windows-added BOM that prevented rule compilation. Browser form submission/reload remains to verify. Offline tests still mock the SDK boundary. Next feature: organiser review and/or the voting flow, with server/data-boundary eligibility and round-state checks before public-demo claims.

## Proposal requirement review follow-up

Proposal registration and organiser approval/rejection now exist, enforced by protected demo memberships and Firestore rules. Run npm.cmd run demo:seed after starting/restarting emulators. See PROPOSAL-REVIEW.md for the PDF mapping and live verification. Anonymous access no longer authorises proposals. Proposal-phase gating now exists in Firestore. Voting/round-transition controls and funding results remain pending.

## Current application direction (supersedes earlier demo defaults)

On feat/app-authentication: real working email/password registration on local emulators, no preset accounts or sample proposals in the product, navigation and dedicated account pages. Email domain now determines roles; see the domain registration update below. Shared account services live in lib/account. The user confirmed local emulators rather than cloud. Earlier demo-seed setup descriptions are historical; use npm.cmd run emulators and register through the app. See HANDOVER.md and PROPOSAL-REVIEW.md for current routes, role rules and validation.

## Proposal publication workflow

feat/proposal-publication: editable submitted/shortlisted/rejected states before publication; only shortlisted proposals can be published; publication locks status/content. Voters/visitors see only published proposals, enforced at the data boundary and updated live. Organiser sees all review states. This is project publication, not final round results or a funding allocation.

## Domain registration update

feat/domain-account-limits: first/last names required; only student.uibk.ac.at (20 accounts) and organisors.uibk.ac.at (two accounts). Names remain private. Atomic profile/quota registration, protected counters, explicit domain validation in both login portals, and same-UID completion for eligible legacy accounts replace first-account role assignment. No seed data or automatic legacy deletion. Exact domains/limits follow the user request.

Registration choices/reset increment: feat/registration-choices-reset removes visible Sign Up, adds organiser/student registration subnavigation and role-specific email validation, reduces students to 20 and keeps two organisers. User-authorised local Auth/Firestore reset and empty persistent export completed; start fresh through Create Account.

## Homepage journey and voting discovery

feat/home-student-voting-journey presents account creation, student proposals, organiser review/publication, signed-in student voting, and published funding results with student notification. Voting, results and notifications are explicitly planned; no voting/result pages, new account types, ballot rules or notification delivery are implemented in this increment. Company interviews will determine the voting method and notification channel; email is not promised. Final results concern the vote and funding decision, separate from an organiser publishing a proposal.

## Proposal navigation and timetable increment

feat/proposal-tabs-round-timeline separates published projects, proposal submission and organiser management. Student submissions require an enabled, scheduled start/end window; only organisers configure or pause it. Firestore request time enforces deadlines; review/publication continue after submissions close. Optional later voting dates are planning metadata, with no ballot or voting method implemented. Existing app data is preserved and submissions stay closed until the organiser configures the window.

## Configurable voting increment (22 November 2026)

feat/configurable-student-voting implements /[locale]/voting and an organiser-only /api/voting/rounds endpoint. Organisers configure the method and title, then freeze published proposals and the timeline at start. Student ballots are final, UID-keyed and unique per voting-round UUID; each later round has its own namespace and published history. Firestore server time enforces the window and create-only rules stop duplicate/racing/edited ballots. Individual ballots are private to the student; organisers publish server-counted aggregates after closing. Proposals/timeline edits lock while voting is armed/open and resume after closure.

Scoring/funding were explicitly accepted by the user: single choice = one point; approval = one point per selected project; complete Borda ranking = N to 1. Budget shares use exact cent arithmetic and stable remainder ordering. No ballots means no allocation. Opening and closing require confirmation; a closed round cannot reopen. Method/date/project changes are refused after opening. Public results and history do not disclose voter IDs or ballot choices.

Validation includes 110 offline tests, production build, isolated actual-route/provider permission/race/deadline tests and browser flows for all three methods and Dutch mobile. Generated verification records were isolated from the application workspace. No email or push delivery is implemented; results are available in the app. Student usability research, consented evidence and final course rehearsal/reporting still require the team. Work remains local and uncommitted.
## Optional proposal picture increment

`feat/proposal-image-upload` adds an optional previewable/removable picture without changing required proposal fields or review/voting rules. JPEG/PNG/WebP inputs are limited to 2 MB, re-encoded and resized to a maximum 1,600-pixel side. Local Storage holds the bytes; Firestore keeps a validated reference. Unpublished images are organiser-only and published images are public, including in voting snapshots. Existing proposals need no migration. Restart existing emulators normally once to enable Storage on port 9199; the launcher preserves Auth/Firestore/Storage in its private local export. No app records were seeded or reset. Lint, typecheck, 120 tests, build, isolated rules/browser checks and image export/restore passed. New translated copy awaits team review; work remains local and uncommitted.

## Student portal and result navigation

feat/student-portal-results: students land on Proposals after authentication; navigation exposes Ground Rules, Proposals, Vote and Voting Results. Dedicated /results separates outcomes/history from ballots. Results remain unavailable until the organiser explicitly publishes them, including after voting closes. Existing per-round privacy and once-only ballots remain. New translated copy awaits team review.

## Manual proposal phase

feat/manual-proposal-controls supersedes the proposal date editor: organisers open or close submissions directly; review and publishing remain available after closure. The voting page owns its date setup. Existing scheduled records remain compatible until changed via the manual buttons. No data reset or new dependencies.

## Organiser round workflow

feat/organiser-round-workflow begins with round title, optional public proposal brief and voting-method setup, followed by manual proposal controls, review/publication, manual voting controls and explicit result publication. Organisers land directly in the workspace. New proposals and ballots are scoped per round; the first setup preserves legacy proposals and later rounds keep separate projects/history. Old drafts can be saved into the new workflow without deleting data. No new dependencies or reset. Validation: 126 offline tests, lint/typecheck/build and isolated production-browser/API/rule workflows. New copy awaits team review.

## Previous-round cleanup

feat/delete-previous-rounds lets organisers delete earlier published rounds through confirmed history actions. The current round and accounts are protected. Scoped proposal/ballot/result/image cleanup is retryable after interrupted Storage access, while shared and ambiguous legacy resources are retained. No workspace reset was performed. Validation: 132 offline tests, lint/typecheck/build, isolated API/SDK deletion/recovery checks and production-browser confirmation/mobile checks.

## Discoverable completed-round deletion and concise results

feat/personal-signout-clear-results personalises sign-out with the current profile name and collapses organiser result explanations. Published round deletion is visible near the top and now allows the sole/current published round; active or unpublished rounds remain protected. Current-round cleanup clears its pointer/settings, preserves accounts, supports retry and guards concurrent new-round creation. This supersedes the earlier requirement to create another round before deleting a completed one. Validation: 138 tests, lint/typecheck/build and isolated production-browser/API checks.

Empty draft lifecycle: Manage Funding Round now offers confirmed Delete Empty Round for an organiser when no proposal, ballot, result or frozen project belongs to the current draft. The server rechecks these constraints and clears matching round/schedule pointers in one transaction, preserving accounts/quotas/budget and unrelated data. Open voting is disabled and explained until a proposal is published. Existing published-round cleanup remains unchanged. Validation: 156 tests, lint, typecheck, build and isolated organiser/student browser/emulator flow. New copy awaits team review; changes remain on main until end-of-day commit/push.

Organiser/result presentation refinement: the overview keeps only round context and stage controls. Settings/details/testing/open-voting review/publication/next-round setup use separate URL-addressable panels with back navigation. Published results highlight score-based places and funding, correctly share ties and avoid no-vote winners; existing proportional allocation and release permissions remain unchanged. Validation includes 163 offline tests and an isolated organiser/student publication walkthrough. Copy awaits team review; changes remain on main pending end-of-day commit/push.


Interview refinement: round setup selects Student proposals or Organiser-provided projects. The second path reserves project/image submission for organisers, permits direct project publication, and replaces student submission controls with project preparation and voting. Source is immutable once created; old rounds default to students. UI, provider/server validation and Firestore/Storage rules enforce the choice. New EN/NL copy awaits team review. Validation: 173 tests, lint, typecheck, production build and isolated organiser/student emulator/browser checks. Local changes on main only.


Registration refinement supersedes earlier capacity notes: students have no registration cap; organisers are capped at three. English/Dutch account-count notices have been removed. Provider and Firestore enforcement verified with 174 tests, lint, typecheck, production build and separate emulator registration checks. Existing accounts/counters preserved; no reset needed.


Organiser workflow refinement: proposal review now offers Continue to voting setup. Voting closure leads to a private count/review step; publishing is a later separate confirmed action using the saved reviewed aggregate, never a combined recount/publication. Students/guests cannot read counted results before publication. Existing one-ballot constraints, scoring and proportional allocation remain. New copy awaits team review.


Funding refinement: cap each proportional allocation at the frozen project request, leaving excess unallocated. Normalize older result views using the same cap without rewriting historical snapshots. Results use numbered places only, with no winner/trophy wording. Combined count/review/publication and cap validation: 178 tests, lint, typecheck, build and isolated browser/API/rule checks, including EUR 20,000 awarded from EUR 100,000 with EUR 80,000 unallocated. Existing workspace data preserved.
