# Production verification — 26 December 2026

## Finalisation follow-up — 26 December 2026

The original stage results below are retained evidence. This follow-up supersedes their Firefox/WebKit availability limitation and records the narrowly scoped final corrections. No new report or full acceptance rerun was created.

- **Source correction, pending deployment approval:** seven existing message values in each of en/nl/de-AT now describe reusable organiser invitations and use environment-neutral account/proposal/image/voting connection errors. Explicitly local emulator-example instructions and the local-only QR network explanation were retained. No routes, layouts, account logic, voting rules or authentication configuration changed. New wording remains a first pass for team review.
- **Focused browser PASS:** isolated Playwright Firefox 162.0.1 and WebKit 27.2 on Windows each completed live student registration, persistent session after reload, logout/login, PNG selection/browser compression and actual private image upload, PDF upload, proposal submission, ballot review/confirmation, disabled duplicate-vote controls and published result display. Representative English desktop, Dutch tablet and Austrian German mobile-width routes passed without overflow or missing messages. Each browser recorded zero uncaught page errors. Test fixtures comprised an invited synthetic organiser, one synthetic student and round/proposal per engine; exact owned accounts/files/records were cleaned. Four pre-existing Auth accounts remained. No existing organiser was a mutation target in this follow-up.
- **Corrected copy PASS:** both engines checked the new invitation label and instructions on localhost:3002 in all three languages at 390px width: six passes, no horizontal overflow. An initial assertion compared CSS-transformed `innerText`; comparing literal label `textContent` corrected the test without changing existing styling.
- **Targeted tests PASS:** `vitest run i18n/messages.test.ts lib/backend/registration-diagnostic.test.ts lib/backend/http.test.ts` passed nine tests across three files. Previous complete suites/builds and the six voting method/audience combinations were reused, not rerun.
- **Organiser consistency PASS, read-only:** Elias's Auth user was enabled; Firestore role was organiser with disabled/deletionPending/claimsPending clear; technical `role=authenticated` and `app_role=organiser` claims agreed. No password, role, session or permission change was made during this follow-up. The previous session-revocation incident remains disclosed below.
- **Recovery/reset readiness:** no recovery-key digest was configured and no reset was in progress at the read-only check. Key generation/safe storage/status verification is therefore a manual prerequisite to any actual account reset. FINAL-HANDOVER.md gives the exact existing UI procedure. No key was generated or rotated, and no real reset was executed.
- **Sanitised logging review:** registration reports only a server-controlled operation and allowlisted exception type/code; targeted tests verify arbitrary private values are discarded. Generic public responses remain unchanged. Other essential routes generally lack that per-operation production trace; this is a documented diagnostic limitation, not a confirmed new production failure. No broad logging changes were introduced.
- **Infrastructure/access:** published free limits were reviewed against current official references below. Actual dashboard usage/plan eligibility and fresh authenticated Vercel runtime logs were unavailable. The Vercel plugin was not connected; no permission or integration change was made. Owner-provided earlier warning-only logs are historical evidence. No billing, cloud rules/indexes/policies or environment values were changed.
- **Documentation:** FINAL-HANDOVER.md is the comprehensive Elias/team guide. README and relevant existing technical guides now identify it as the current operational procedure; historical initial-bootstrap/import instructions are not instructions to recreate the deployed environment. Publication permissions remain separately documented.
- **Final candidate check PASS:** 13 modified/new candidates, all translation catalogues or documentation; zero configured protected-value/private-key findings, no package/lockfile changes and zero staged files. Protected environment files and temporary browser packages/results remain ignored. `git diff --check` passed. Existing main, remotes and company upstream were preserved. The proposed commit is `Clarify organiser invitations and finalise project handover`; upload/deployment awaits explicit approval and must use only `git push team main`.

Remaining manual checks are physical smartphone camera/QR scanning, Safari on an actual Apple device, host subscription/usage and organisation-repository eligibility, current Vercel runtime logs, and owner recovery-key possession. Windows WebKit coverage is not physical Safari certification. The website itself does not scan QR codes or request camera permission. Upload/voting compatibility was tested against the existing deployed application; the copy-only patch still requires approved commit/push and automatic deployment verification.

Commands used for this follow-up are targeted checks and private ignored browser tooling; no application package/lockfile changed. No source was committed, pushed or deployed.

Scope: the existing group-01 application and https://group1-project-pi.vercel.app. This is the current verification checkpoint; older implementation-report statements about uncommitted lifecycle features or pending cloud activation are historical.

Source checked: `f5de9608f716c07478a13dbeea99b784ca3a8ecd`. Local main and remote team/main match. No application source, dependencies, cloud policies, branding or design were changed during these checks. No commit, push, deployment, full account reset or billing change was performed.

## Stage results

| Stage | Result | Evidence and limits |
| --- | --- | --- |
| 1 — Core application | PASS for tested workflows | Live student and invited-organiser registration/login; round creation/configuration; student and organiser proposal submission; review decisions; publication locking; image/PDF uploads; restricted downloads; account statistics. |
| 2 — Voting and funding | PASS for six method/audience combinations; physical scanning NOT VERIFIED | Single, approval and ranked voting exercised in both university and public rounds. Actual organiser QR rendering/link checked. Camera/device scanning was unavailable. |
| 3 — Accounts/security | PASS for scoped controls; preservation exception below | Live invitations, capacity checks, applications/rejection/notifications, suspension/reactivation, password change, deletion, replacement and grant revocation. Destructive recovery, concurrency and full reset reuse the completed isolated-emulator evidence. |
| 4 — Browser/production stability | PASS for tested Chrome/Edge cases; other browsers/logs NOT VERIFIED | Live representative page, language, viewport and authenticated journeys passed. Firefox, Safari/WebKit, physical mobile devices and authenticated Vercel runtime logs were unavailable. |
| 5 — Infrastructure/free plans | Published limits reviewed; actual dashboard usage/plan NOT VERIFIED | No paid features enabled. Free-plan deployment/collaboration configuration needs the owner dashboard confirmation described below. |

No production application defect requiring a repair was established. This report does not certify untested devices, real election eligibility, unlimited capacity or the hosting account's billing state.

## Proposal content: intentional limitation

Submitted title, description, funding request and attachments are immutable. There is no organiser content-editing workflow. This is an existing functional limitation accepted by the owner, not a production bug. No editing feature was added.

Live checks confirmed that re-submitting an existing proposal ID is rejected, students cannot review proposals, organisers can change submitted/shortlisted/rejected decisions before publication, and published proposals reject subsequent status changes. Stored title and description remained unchanged throughout review. Normal round settings can still be configured while the round is a draft.

Student proposals were exercised with collection open. Public rounds use organiser-provided proposals. Opening voting while proposal collection remains open is correctly rejected; closing collection allows voting to open. An initial verification fixture omitted that close step and was corrected without changing the application.

## Live voting and storage evidence

- University single/approval/ranked: valid ballots accepted; invalid choices and repeat ballots rejected. A student's account was deleted, its ballot preserved, and a newly registered account with the same email was prevented from voting again.
- Public single/approval/ranked: unauthenticated voting accepted with a server-issued browser cookie. Missing-cookie, invalid-choice and duplicate-cookie submissions were rejected. Share destinations loaded successfully.
- Each of the six rounds was opened, closed, counted and published. Publishing before counting was rejected. Expected one-ballot totals were 1, 2 and 3 points respectively for the two-project fixtures. Every allocation stayed within its project's request; allocated plus remaining budget equalled the round budget.
- Public duplicate protection is per browser cookie, not independently verified person. Another browser/device or cleared cookies can represent another public voter. This existing limitation was not changed.
- A real WebP image and PDF were uploaded directly to private Supabase buckets using Firebase-authenticated, exact-path grants. Proposal attachment validation succeeded.
- Organiser PDF download returned matching bytes via a short-lived signed URL with approximately 60 seconds lifetime. Student and anonymous document requests were denied, and the public-bucket URL did not expose the PDF. This run verified access and token lifetime, not a fresh timed expiry wait; previous successful expiry evidence is reused.
- Deleting a synthetic account removed its outstanding SQL upload grants. Its old Firebase token could not upload to the formerly granted path.
- The actual organiser browser rendered an SVG whose module paths matched the QR library output for the exact live public-voting URL, including its round ID. The destination responded successfully. This was an encoding/render/link check, not independent camera decoding. The website displays a QR code for an external phone camera/scanner; physical camera permission behaviour was not tested.
- No fresh 10 MB boundary or compression matrix was repeated; those unchanged paths retain their existing automated coverage. This run used small genuine image/PDF payloads.

## Accounts and browser evidence

Live API checks covered generated email-bound invitations and expiry, refusal to exceed three active organisers, pending applications without domain-derived privileges, capacity-limited approval, application rejection and notification updates. After deleting a synthetic organiser, another independently registered synthetic identity redeemed its invitation and occupied the freed position. Password updates, session revocation, suspension, access denial, reactivation and resumable deletion passed using synthetic targets.

The account overview returned student totals without exposing the synthetic student's identity. The actual organiser User Management page initially showed its collapsed administration panel and fitted a mobile viewport. Notification data updates were checked through the application/database; exhaustive unread-counter interaction was not repeated.

A fresh Chrome browser completed student registration, persistent session after reload, named logout confirmation, logout, login, name editing, password change with forced sign-out, login using the new password, and previewed/explicitly confirmed deletion. Another fresh Chrome browser completed organiser login, dashboard navigation, public-round creation through the real form, QR sharing and User Management navigation.

Chrome and Edge each passed 21 representative page/viewport checks: 12 English desktop routes plus home, proposals and sign-in samples across English, Dutch and Austrian German at mobile/tablet widths. The intended ground-rules path is `/rules`; an initial test used `/ground-rules` and was corrected. That 404 was a test URL error, not a broken website link. No uncaught browser exceptions, missing-message errors or horizontal overflow appeared in the tested cases. Screenshots were not used to certify every visual detail; exhaustive link crawling and authenticated journeys in every browser/locale were not performed.

Prior passing lint, TypeScript, 317 unit/regression tests, 11 isolated Auth/Firestore/Storage acceptance cases, both production builds, 31 production-runtime checks and the protected-artifact scan were reused. The isolated acceptance cases include competing invitations, three-organiser capacity, protected owner enforcement, stale authentication, partial failures/retries, deletion/re-registration, organiser replacement and recovery/full-reset safeguards. Those destructive cases were not repeated against cloud accounts.

The four formerly affected production API routes remained responsive: unauthenticated registration, recovery and organiser requests returned 401; public voting overview returned 200. No unexpected HTTP 500 was observed in the scoped requests. Authenticated Vercel runtime logs were not accessible, so no complete server-log clearance is claimed. Existing Google authentication `credentials`/`fromJSON` deprecation warnings remain non-blocking maintenance items; no dependencies were changed to suppress them.

## Verification incident and preservation limits

One account test incorrectly selected an existing organiser as though it were the protected owner. The suspension action succeeded, and the test immediately stopped on its unexpected status. This was a verification-fixture error, not an application authorisation defect: the targeted account was an ordinary organiser.

The account was promptly re-enabled and its existing organiser role/claims restored. Its password was not changed. Session revocation cannot be reversed; that organiser may need to sign in again. Therefore, this run must **not** be described as having left every existing account/session entirely untouched. Subsequent mutation checks used synthetic targets only, and owner-protection evidence was reused from isolated emulators. No existing account was deleted, and no existing proposal, voting result or stored file was intentionally changed.

## Cleanup and final observed inventory

Temporary Auth accounts, profiles, invitations, proposals, rounds, ballots/results, uploaded objects and SQL upload grants created by the recorded API fixtures were cleaned by exact owned identifiers. Temporary notification/application records were removed. Known synthetic per-user counters were removed; shared security counters were preserved.

Final cloud inventory at 18:41 UTC:

| Item | Observed value |
| --- | --- |
| Existing Firebase Authentication accounts | 4 |
| Active organisers | 2 |
| Registered Firestore profiles | 3 |
| Verification Auth accounts remaining | 0 |
| Voting rounds / proposals | 0 / 0, matching the initial inventory |
| Pending Supabase SQL upload grants | 0 |
| Existing workspace budget | 10,000,000 cents, unchanged |
| `project-images` / `supporting-documents` | Both private; each configured for 10,485,760-byte maximum uploads |

No synthetic current-round/schedule pointers remained. One anonymised account-completion receipt remained in `givingAccountJobs`; it was retained rather than deleting a record without an exact saved ownership identifier. Anonymous lifecycle receipts and shared security metadata are not user accounts or project content. The Auth/profile count difference predates these checks; no pre-existing incomplete account was repaired or removed.

Credentials were not printed, rotated or added to source candidates. Protected dotenv and private verification/browser directories remain Git-ignored. Private verification material remains under ignored `.secrets/account-lifecycle/`; it must not be shared as part of this report. Existing emulator data was not used or reset.

## Free-plan limits and operational cautions

These are published limits checked on 26 December 2026, not measurements of current monthly usage.

| Service | Relevant published allowance | Actual usage visibility |
| --- | --- | --- |
| Firestore free quota | One free database; 1 GiB storage; 50,000 reads, 20,000 writes and 20,000 deletes daily; 10 GiB outbound/month. | Resource counts above are known. Daily operations, storage usage and transfer dashboard totals were unavailable. |
| Firebase Authentication | New accounts: 100/hour/IP. Spark password-reset email quota: 150/day. Identity Platform's no-billing Tier 1 daily limit, if enabled, is 3,000 active users. | Identity Platform enablement and project quota counters were not inspected. |
| Supabase Free | 500 MB database, 1 GB file storage, 5 GB uncached plus 5 GB cached egress; projects may pause after one inactive week. | Bucket privacy/caps and pending grants were read live. Project-wide storage, egress and database usage totals were unavailable. |
| Vercel Hobby | 100 GB fast transfer, 10 GB origin transfer, 1 million CDN requests and function invocations, 4 CPU-hours and 360 GB-hours memory/month; 100 deployments/day; up to 300-second functions under the documented compute model. | Current subscription/trial state, usage counters and exact deployed function settings were unavailable. |

Sources: [Firestore quotas](https://firebase.google.com/docs/firestore/quotas), [Authentication limits](https://firebase.google.com/docs/auth/limits), [Supabase pricing](https://supabase.com/pricing), [Vercel Hobby](https://vercel.com/docs/plans/hobby).

Direct browser-to-Supabase uploads and signed document downloads avoid sending a 10 MB PDF through Vercel's default 4.5 MB request/response ceiling. Existing backend metadata requests remain small. See [function limits](https://vercel.com/docs/functions/limitations). No paid upload option was enabled.

Important hosting-workflow qualification: Vercel's current [limits page](https://vercel.com/docs/limits#connecting-a-project-to-a-git-repository) states that Hobby projects cannot connect organisation-owned Git repositories. Its [collaboration guide](https://vercel.com/docs/deployments/troubleshoot-project-collaboration) separately says public-repository collaboration is free and private-repository collaboration is unsupported on Hobby. Those statements do not prove this existing organisation-repository integration and every colleague-authored deployment are free/supported. The live site working and team/main matching source do not establish the hosting subscription or future contributor eligibility. Confirm the actual account is Hobby, has no paid trial/upgrade, and supports this exact connected repository before promising automatic deployments for every colleague. No visibility, integration or billing changes were made.

Owner checks before a presentation: inspect Firebase Usage, Supabase Usage/project availability and Vercel Usage/Plan; confirm sufficient remaining quota and that no paid trial is active. Firestore polling, large image downloads and repeated synthetic account creation consume quota. Free limits can pause service; this verification cannot guarantee availability under arbitrary load. Keep the existing January backup/shutdown process.

## Remaining verification and review URLs

The tested core workflows are suitable for controlled teammate testing, subject to the disclosed session incident and platform checks. Remaining manual checks are physical iOS/Android QR scanning/camera behaviour, Firefox/Safari, current Vercel runtime logs and the free-plan/dashboard/collaborator-deployment confirmation. No application repair is proposed on the evidence collected.

- Live: https://group1-project-pi.vercel.app/en
- Existing emulator development: http://localhost:3001/en
- Separate cloud-connected local development: http://localhost:3002/en

The cloud-connected local server was found stopped and restarted separately on port 3002 with Node 24. A sandbox-only SWC cache permission error was resolved by running the existing launcher under the normal user; no dependency or configuration repair was needed.

Only this verification report and its implementation-report pointer are intended documentation changes. The company remote and existing upstream remain unchanged. Committing, pushing, deploying any repair, real account resets or billing changes still require explicit approval.
