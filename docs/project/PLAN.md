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
- Twenty generated identities, one final ballot per identity per round.
- Quadratic voting: 100 points; n votes cost n squared points. This aligns with the sandbox, but the PDF does not mandate it.
- Secret ballot: no public voter-to-choice links. Private eligibility records must be kept separate from public audit data.
- Allocate EUR 100,000 proportionally to summed votes. Use integer cents, largest remainders, and stable project-ID tie breaking. With no votes, do not allocate. Explicitly test budget limits.
- Consent-based student usability tests, minimal collection, anonymised findings. Do not send real student data to the sandbox. Publish participant count, consent process, collected data and a design change.

## Acceptance coverage still to implement

T4-M1: simulated allocation view and production-configuration refusal where applicable.
T4-M2: counted votes, reconciled totals and ballot privacy.
T4-M3: submit a proposal, cast three votes, close and publish the winning allocation.
T4-S1: proposer, voter and organiser reports.
T4-S2: duplicate/over-limit refusal with unchanged state.
T4-S3: public results and authorised proposing, voting and closing.
T4-S4: real-student test summary. Research and student testing require the team to perform them; generated evidence is not acceptable.
