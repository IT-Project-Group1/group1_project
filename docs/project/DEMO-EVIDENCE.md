# OpenCharities technical demonstration evidence

Captured on 22 December 2026 from the local production build using **synthetic accounts and projects in isolated Firebase emulators**. Main application data was not used. These are development checks, not real-student research, a timed cold rehearsal, or an examiner's acceptance decision. The course's frozen criteria remain authoritative.

## Rules handout

- [One-page A4 PDF](ROUND-RULES.pdf) — verified as exactly one page.
- [Editable rules source](ROUND-RULES.md).
- The live Ground Rules page contains the fuller explanation in English, Dutch and Austrian German.

## Captured product evidence

| Criterion | Captured view | What it demonstrates |
| --- | --- | --- |
| T4-M1 | [Published results](evidence/published-results.png) | One funding statement appears below all results: amounts are simulated and no real money is held or transferred. |
| T4-M2 | [Count verification](evidence/count-verification.png) | Ballot count, project scores, allocations and remaining budget reconcile without displaying voter identities or choices. This is aggregate consistency checking, not an independent ballot audit. |
| T4-M2 / M3 | [Private count review](evidence/private-count-review.png) | Actual synthetic ballot records are counted by the application; review is separate from publication. |
| T4-M3 / S3 | [Published results](evidence/published-results.png) | Published results are readable in a logged-out browser. |
| T4-S1 | [My Proposals](evidence/my-proposals.png) | A signed-in proposer sees their own published proposals grouped by funding round, with points, position and funding. |
| T4-S2 | [Budget refusal](evidence/budget-refusal.png) | An organiser checks EUR 100,000.01 against the EUR 100,000 limit and receives a plain-language refusal. Saved results are unchanged. |
| T4-S3 | [Organiser access denied](evidence/organiser-access-denied.png) | A logged-out visitor cannot use organiser controls. The direct unauthenticated management request also returned an authorisation refusal. |
| Round rules | [Ground Rules](evidence/round-rules.png) | Eligibility, proposal sources, scoring, privacy, funding and optional public voting are explained. |

## Budget check and evidence limits

The organiser's **Count Verification → Check an Allocation Total** form uses the same budget validation as the funding calculation. The check is read-only: it does not redistribute money, override the vote, save a proposed amount or alter ballots/results. The exact limit is accepted; one cent over it is refused; malformed input is rejected. Before/after stored-result comparisons confirmed no changes. Students and guests do not see this form.

The application still calculates real result allocations automatically from the declared voting rule. This evidence does not claim that a manual allocation editor exists or that the examiner has accepted this interpretation of T4-S2.

## Still to capture for the final assessment

- The final examiner dataset and credentials, published through the course's agreed channel; do not put credentials in this document or repository.
- The fresh-browser, timed proposal → three generated voters → count → publication journey, including the newly submitted proposal and duplicate-vote refusal.
- A guest's refused university ballot attempt alongside unchanged ballot count/state.
- The organiser's final published audience view; its private review is captured above.
- Real-student testing and consent summary (T4-S4), prepared by the team from actual research.
- The registered artifact/access arrangement, offline fallback and final frozen-sheet rehearsal.

Those items require the final assessment preparation. Existing automated and isolated browser checks support them but do not replace them.
