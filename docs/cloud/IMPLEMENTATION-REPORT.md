# OpenCharities Innsbruck — Temporary Cloud Testing Implementation Report

## Simplified self-service deletion — 26 December 2026

Students, organisers and protected owners now use the same Cancel / Delete Account confirmation dialog in Edit Your Profile. The profile preview, typed phrase and recovery-key input were removed. The client skips reauthentication for a recent session and prompts for the current password only when needed; the server independently enforces recent authentication and explicit boolean confirmation. Successful resumable deletion signs out and redirects to the locale homepage. Existing anonymisation, retained proposals/files/ballots/results, duplicate-vote protection and upload-grant revocation are unchanged. Administrative deletion of other accounts and bulk resets keep their separate safeguards.

Account-independent recovery remains available with a saved administrative key. An additional offline administrator command, `scripts/restore-owner-invitation.mjs`, can issue a private email-bound protected-owner invitation using approved testing-project administrative credentials even when no organiser or saved key remains. It has no website endpoint, respects the three-active-organiser cap and active-reset lock, expires invitations after 24 hours, stores only a digest in Firestore, and writes the private token only to an ignored local file. It was not executed against the cloud. FINAL-HANDOVER.md documents the controlled recovery procedure.

Verification: lint (excluding private browser caches), TypeScript, 323 unit tests and the production build passed. All 13 acceptance cases passed on fresh isolated Auth/Firestore/Storage emulators, including recent/explicit self-deletion for all roles and recovery after the last protected organiser deletes itself without a configured key. Three additional isolated Firefox UI journeys covered English student, Dutch organiser and Austrian German owner deletion, Cancel, conditional password entry and homepage redirection. Test-only browser/proxy processes were stopped; existing emulator data and all real cloud accounts/data were untouched. New copy is a first pass for team review; existing brand controls and styling were preserved. The authorised team-only commit/push and Vercel verification follow these checks.

## Current production verification — 26 December 2026

See [PRODUCTION-VERIFICATION-2026-12-26.md](PRODUCTION-VERIFICATION-2026-12-26.md) for the latest deployed acceptance results, intentional proposal-content immutability, browser/physical-device limits, account-verification incident and restoration, synthetic cleanup and free-plan qualifications. That checkpoint supersedes the historical activation/deployment status below. No application repair, new commit or deployment was performed during this verification.

Finalisation follow-up: reusable invitation wording and environment-neutral production errors were corrected in seven existing message values per language, pending owner commit/deployment approval. Nine targeted tests passed. Focused Firefox 162.0.1 and Windows WebKit 27.2 authenticated/upload/voting journeys passed, as did six local corrected-copy/mobile checks; synthetic fixtures were cleaned. Elias's account consistency was confirmed read-only. No owner recovery digest is configured yet: follow FINAL-HANDOVER.md to generate/save/verify it privately before separately approving an actual reset. FINAL-HANDOVER.md now consolidates architecture, local/team setup, cloud access, deployment constraints, account/recovery/reset, diagnosis and shutdown. No backend logic, package, cloud policy, credentials, permissions, commit or deployment changed in this follow-up.

## Account lifecycle update ? 23 December 2026

Navigation/privacy refinement: User Management is now a separate organiser profile-menu destination, with two summary cards and two expandable administration rows. Its API excludes student identity records and sign-in activity. Password change and self-deletion are part of Edit Your Profile; the previous settings URL redirects there. The header notification graphic and unread counter are smaller.

The new lifecycle implementation is local and uncommitted. The existing deployed runtime repair remains at commit `16248dfca08c12eac769aa8b4e72df472ae944fc`; no new push or deployment has been performed. The manual cloud account reset remains paused and both existing cloud organisers are preserved.

[ACCOUNT-LIFECYCLE.md](ACCOUNT-LIFECYCLE.md) documents the settings and organiser screens, account-only deletion/reset semantics, private invitations, owner recovery without a website account, concurrency controls, test results and approval gates. It also distinguishes tested emulator/API behaviour, read-only online checks and the still-pending authenticated live cloud acceptance. New UI copy is a first pass for team review.

Final verification: lint and TypeScript passed; 317 unit/regression tests passed; the 11 separate Auth/Firestore/Storage acceptance cases passed; both production builds passed; all 31 production-runtime checks passed; 18 signed-out desktop/mobile/language browser checks passed. The final artifact scan checked 1,455 files with zero findings, and the 54 source candidates contain no protected values. No files are staged.

The read-only cloud inventory still contains the two intended enabled organisers and two profiles. No lifecycle control document has been created online. The next steps requiring explicit approval are rules/index publication, scoped synthetic cloud acceptance, and separately the team-only commit/push/automatic deployment and real account reset.

The earlier runtime-warning note remains non-blocking. Two private login-email identifiers were redacted from its uncommitted readiness section during the candidate security check. Protected environment and credential files were not edited. Existing remotes, main, upstream, data, branding and assets remain intact. Historical sections below describe their original review dates and are not the activation status of this new lifecycle feature.


Prepared: **22 December 2026**. Intended online testing period: until approximately **14–21 January 2027**.

**Status:** reviewed Firestore rules/indexes were published with explicit approval exclusively to group1-testing; both indexes are READY. Supabase policy/rollback setup is owner-confirmed and live acceptance passed. The app runs locally on port3002. Authorised cleanup removed the temporary fixtures while preserving the two intended organisers and sealed bootstrap. Public hosting/repository release remain unapproved. The approved cloud source was committed/uploaded privately as8a40fc65ea6312b8cff939b63064851ed072e60b. The newer automatic-hosting preparation remains uncommitted/unpushed. No public deployment, local-data migration, company-project change or billing change occurred. No conversation transcript was added or shared.

## Follow-up Review — 22 December 2026

### Latest: automatic main-deployment preparation

The cloud implementation was previously committed/uploaded privately to team/main as8a40fc65ea6312b8cff939b63064851ed072e60b; origin and origin/main upstream remained unchanged. The owner now selected native Vercel Hobby GitHub integration with automatic main deployments. Current official documentation states collaboration on public repositories is free, while private organisation Git integration is unsupported on Hobby. GitHub Admin access does not confer paid host seats/dashboard rights. A colleague-authored Production push remains a required post-approval activation check; no actual Vercel build/deploy is claimed.

Prepared vercel.json main=true plus catch-all **=false, preserving native Next/Node24/Frankfurt/build settings. Added VERCEL-AUTOMATIC-DEPLOYMENTS.md with exact release/asset/history permission gates, Production variables, organisation-scoped GitHub App access, main Production branch, owner-controlled initial deployment and routine colleague-push workflow. Updated the older manual-only deployment guidance. Local config-rule validation is appropriate to this JSON/docs-only change; completed application tests were not repeated. The new changes remain uncommitted/unpushed. No repository visibility, cloud policy, private credential, emulator data, Git remote, billing or public deployment was changed.

### Owner recovery and private source upload preparation

The owner explicitly identified their retained organiser account. Its actual Auth UID, enabled organiser profile and trusted technical/application claims were verified read-only in group1-testing. Only OWNER_RECOVERY_UIDS was updated in `.env.online-test.local`; all other protected environment values were compared and preserved. The real configuration parser accepts exactly that UID. Both complete Auth records and both organiser profiles are identical before/after; no account login, role change, activation or removal was performed. The online-only loopback3002 process tree was verified and restarted to load the setting; emulators were not stopped.

Commit/upload preparation remains local. The company origin and origin/main upstream are preserved. Private team access confirms team/main at f1168b8, matching local HEAD before the proposed commit; no push is needed to reconcile existing history. See COMMIT-PLAN.md for the source scope, final exclusion review and explicit team-only approval request. No commit/push/visibility/billing/public deployment was performed during this preparation.

### Final acceptance and authorised cleanup

The actual short-lived document-link check completed successfully: access worked initially and failed after65seconds. It was not unnecessarily repeated. The owner confirmed both Supabase SQL files succeeded, exactly one reviewed INSERT-only storage policy exists, there are no conflicting policies and no synthetic SQL test grants remain.

With explicit cleanup authorisation, a recorded-ID/synthetic-marker plan removed5 verification rounds,8 proposals and their ballots/results,4 uploaded files and4 temporary Auth accounts, plus scoped profile/request/notification/grant records. Only the two intended invitation-bound organisers were retained; both remain active and bootstrap remains sealed. Focused post-cleanup reads confirm2 Auth users,0 rounds,0 proposals, no active round, no remaining upload grants and private buckets. Original local emulator data, non-test records, rules/indexes and remotes were preserved. The test-only browser profile, local synthetic files and redundant temporary credential file were removed; `.secrets/organiser-logins.json` privately preserves the two intended logins.

The33 live grouped checks completed across account/voting API(10), storage(9), browser pages(7), browser file/CORS(3) and private access/expiry(4). The latest source validation remains lint/typecheck,313 unit tests across47 files and production builds; no application code changed in this final verification/documentation work. No full test suite was unnecessarily rerun after cleanup. [FINAL-HANDOVER.md](FINAL-HANDOVER.md) now records exact colleague setup, the uncommitted-source/upload gate, free Vercel steps and January preservation/shutdown. Owner recovery UID selection, release permission, source upload and public-host runtime acceptance remain pending their respective owner actions/approvals.

### Latest: approved publication and live cloud acceptance

Owner CLI login was restored. Exact target/config/hashes were rechecked before successfully publishing only Firestore rules/indexes to group1-testing. Index snapshots show0 before/2 after, both READY, with no index deletion or runtime IAM expansion. Supabase grants moved from404 to200 after the owner's manual migration; actual HTTP permission behaviour is verified. Owner confirmation of both SQL runs and the one-policy inventory is recorded in the final update above.

Controlled live API tests passed: two invitation registrations and sealed bootstrap; student registration/login and trusted claims; own-profile access, foreign-profile/setup denial and client role-escalation denial; applicant restrictions; both organiser notification feeds and independent mark-read; third approval/activation and duplicate-decision refusal; three-active-organiser cap and fourth rejection. Actual single/approval/ranked rounds passed submission/review/publication locks, gating, immutable ballots, private count, separate results publication and request-capped allocations/remaining funds. Temporary fixtures were retained during acceptance, then removed only after the explicit cleanup request recorded above.

Real Firebase JWT/Supabase tests passed: exact owner/role grants, permitted image upload, wrong owner/role/anonymous/path/MIME/oversize denial, upsert denial, direct-read/listing restrictions, an exactly10MiB PDF upload and signed download, over-limit reservation refusal, pending-image privacy, organiser-only evidence and public approved images with both buckets still private. The actual browser form also uploaded an original JPEG plus10MiB PDF through CORS, converted/resized the JPEG to WebP, and rendered published cloud images. Organiser/student browser login, requests, proposals, results/profile and375px layout passed with zero runtime exceptions. A real signed document link worked initially and was refused after65seconds; anonymous raw object reads, authenticated grant-table reads and invalid Firebase tokens were also denied.

The retained two organiser login passwords/UIDs now exist only in ignored `.secrets/organiser-logins.json`; do not share/commit that file. The temporary all-account credential file was removed after cleanup. Owner recovery UID is still a manual protected configuration choice. Existing emulator accounts/data and both Git remotes remain unchanged. Unit/source checks were not unnecessarily repeated for this documentation/verification-only follow-up; the last source validation remains313 tests/47 files plus lint/typecheck/build. Full notes: [ACTIVATION.md](ACTIVATION.md).

### Earlier: protected configuration and initial read-only activation

Historical preparation stage: the publication/authentication blockers in this subsection were subsequently resolved by the latest live acceptance above.

Publication update: the owner approved the reviewed test-project Firestore rules/indexes and Supabase SQL/tests. Target/configuration/hashes were confirmed. The Firebase CLI failed the initial read-only index snapshot because its human-owner login is missing/expired; deployment was not reached and no rules/indexes/data changed. Owner reauthentication is required, without expanding runtime IAM roles. Supabase SQL remains a manual owner action and has not run. Both buckets were rechecked as private10MiB; no cloud test accounts or fixtures were created while activation remains blocked. See ACTIVATION.md for the continuing steps; no new publication approval is needed for the unchanged approved files.

The owner supplied the ignored online configuration and dedicated service-account credentials. Added `scripts/check-online-test.mjs` with CLI-only validation in `lib/config/online-check.mjs`. Actual read-only checks confirmed Firebase Auth/Firestore access, zero Auth users, absent organiser setup state, enabled Email/Password, accepted Supabase publishable/backend keys and two private10MiB buckets with intended MIME types. Anonymous private Firestore access was denied. The Supabase upload-grant table returned404; schema/policy publication remains necessary. No Auth users, application records or storage files were created.

Generated two random email-bound organiser invitations for the confirmed recipients, storing values only in `.env.online-test.local` and ignored `.secrets/organiser-invitations.json`. Added a reusable safe local generator and overwrite-protection tests. No invitation values, passwords or service credentials were printed. Recovery UID remains unset until the owner account exists.

Started the cloud-connected dev server on loopback port3002, keeping default local data separate. Home, organiser signup, sign-in and proposals respond200, unauthenticated organiser API access responds401, and sampled responses contained no protected values. Corrected anonymous proposal listing to constrain status to published, matching the cloud rules. Lint/typecheck,313 tests/47 files and a separate verification-output production build pass. Current online output scan (including dev output) checked1,523 files with zero findings. Existing `.env.local` and emulator data are untouched. Read [ACTIVATION.md](ACTIVATION.md) for exact reviewed publication actions and fingerprints; registrations/uploads/approval/voting still need that gate completed.

### Earlier: Vercel preparation and wallet removal

Vercel Hobby is now the proposed primary host; Netlify is retained as a fallback. Added credential-free `vercel.json` (native Next, Frankfurt, automatic Git deployments disabled), `.vercelignore`, Next tracing exclusions and fail-closed Vercel/local-mode guards. No Vercel account/project was linked, configured or deployed. Source review confirms Node route handlers suit Firebase Admin/Firestore, direct browser-to-Supabase uploads avoid the function payload limit, signed evidence downloads bypass the host, and optimised pictures remain capped at2MiB. Actual Vercel packaging/runtime still needs an authorised build/deployment.

Removed the optional Sepolia demo route/feature and unused config accessor, Privy/viem dependencies and their scoped overrides after tracing all imports. They were not used by any university feature. Pruned333 installed packages. The latest **production audit is clean (0 findings)**; the full audit retains **14 development-tool findings (1 high,13 moderate)**. Earlier wallet-related audit figures below are superseded. No wallet/payment implementation is required for simulated allocation; Firebase account authentication and every required provider remain intact.

Public-source scanning checked353 current candidate paths at its scan point,563 unique reachable historical blobs across8 commits and all local refs; no matching exposed credential patterns or known protected values were found. Existing ignored `.env.local`/emulator data remain private. Public release is **not cleared**: LICENSE-NOTICE is course-only/pending founder confirmation, portraits/names and3 Git identity strings require consent, stock photos contain metadata, and remote-only GitHub content requires owner review. Read PUBLIC-REPOSITORY-REVIEW.md; no licence, consent, repository visibility or history was changed.

MANUAL-STEPS.md and DEPLOYMENT.md now describe the Vercel dashboard/import/Production-only secret settings and owner-controlled manual deployments. Public repository release, credential use, cloud policy publication and first deployment remain distinct approval gates. Backup and January14–21 shutdown instructions are preserved and extended to the selected host.

Final verification after removal: lint, strict typecheck,310 tests/45 files, default local production build and VERCEL=1 online-configured Next production build all passed. Online artifact scan:1,217 files, zero findings. Old generated route validators initially referenced the deleted optional demo; refreshing Next route types and removing its disposable verification validator resolved that cache-only error before the final passes. No live cloud/runtime tests were repeated or claimed.

- Reviewed the existing working tree before changing it; retained main, its existing commit and both remotes. No existing emulator records were reset or migrated.
- Updated Privy within major version 3 to 3.54.0 and narrowly updated transitive WebSocket/semver dependencies. Remaining audit findings are documented below; no forced incompatible upgrades were applied.
- Strengthened environment guards: local mode accepts only the demo project, online builds require a browser-safe `sb_publishable_` key and a valid application origin, and the online launcher prevents Next from restoring emulator endpoints from local dotenv files.
- Corrected the prepared Supabase policy to accept upload preflight `contentLength` and final `size`, giving actual size precedence. Added rollback-only SQL assertions in `supabase-storage-tests.sql`. Neither script was executed against cloud storage.
- Prepared `.github/workflows/verify-online-test.yml`: a manually triggered Ubuntu/Node24 clean install, checks, offline Netlify packaging and artifact privacy scan, using fictional public settings and no deployment command or cloud credentials. It has not been uploaded or run. WSL and Docker are unavailable locally; the Windows adapter failure is not claimed resolved.
- At the earlier preparation stage, added `MANUAL-STEPS.md` with the ordered Firebase, Supabase, team GitHub and Netlify steps while protected configuration was absent. The latest activation update above supersedes that configuration/connectivity status.

## 1. Changes Implemented

- Explicit local/online-test environment selection, cloud project pinning, separate Firebase app/session names, protected configuration template and launcher, separate build output and a small online prototype indicator.
- Firebase cloud Auth/Firestore providers and trusted Node backend operations; Supabase private picture/evidence storage with exact-path expiring upload grants, final attachment checks and controlled reads.
- Protected two-organiser setup, later organiser applications, atomic approval/rejection with a three-active-organiser cap, unread in-app notifications, role-token refresh and audited owner recovery/removal.
- Original online images up to 10 MB, browser resize/compression towards 300–500 KB, decoded server image validation, online evidence up to 10 MB and provider-aware references preserving local assets.
- Cloud-specific Firestore rules/indexes/config and Supabase SQL prepared separately from the emulator configuration. None were published.
- Backend origin/body limits, durable server-side rate counters, server-only cloud administration, sanitised public proposal/round records, disabled-account checks and blocked online developer/Stripe/sandbox routes.
- Manual free-hosting configuration/workflow, team collaboration guidance, private backup helper and January shutdown instructions.

## 2. Existing Features Preserved

Existing Next.js App Router, React, strict TypeScript, Tailwind/brand components, responsive navigation and EN/NL/de-AT translations remain. Student sign-up/sign-in, profile names, sign-out confirmation, unlimited student registrations, proposals/evidence, reversible review before publication, published proposal locks, round grouping and lifecycle, all three voting methods, immutable university ballots, public cookie/QR voting, separate close/count/review/publish, results/rankings, request-capped proportional funding, remaining budget and round deletion remain.

Funding is still simulated. No real transfers, email/SMS/FCM, institutional SSO, paid functions or second Supabase registration system were added. Local commands, demo project and emulator data export/import locations remain. Existing local organiser profiles remain approved and are not deleted or migrated. New organiser setup now correctly requires invitation/approval, including locally.

## 3. Files Modified Or Created

Main implementation areas:

| Area | Files/folders |
| --- | --- |
| Environment/security configuration | lib/config/environment.ts, server.ts, build.ts, launcher.mjs, cloud-operations.mjs, .env.online-test.example |
| Accounts/backend | lib/account/managed-provider.ts, lib/backend/, app/api/accounts/ |
| Approval UI and notifications | features/organiser-approval/, app/[locale]/organiser-requests/, app/api/organisers/ |
| Cloud application providers | features/project-proposals/cloud-provider.ts and online-server.ts; features/round-schedule/cloud-provider.ts; features/student-voting/cloud-provider.ts, cloud-store.ts and online-server.ts |
| Cloud routes/files | app/api/online/, lib/storage/ |
| Rules/indexes | firestore.cloud.rules, firestore.cloud.indexes.json, firebase.cloud.json, docs/cloud/supabase-storage.sql |
| Local security hardening | firestore.emulator.rules, storage.emulator.rules |
| Hosting/tooling | netlify.toml, .github/workflows/deploy-online-test.yml, .github/workflows/verify-online-test.yml, scripts/online-test.mjs, scripts/cloud-backup.mjs |
| Handover | README.md, AGENTS.md, HANDOVER.md, CONTRIBUTING.md, docs/cloud/ |

Provider factories and related account/navigation/upload/voting components were updated in place. Translation keys were added to all three locale files. package.json/package-lock.json include the required SDKs and compatible security updates. tsconfig.json contains Next-generated type include paths for the separate build directories. Generated outputs, runtime logs, synthetic verification identities and private data remain ignored. A complete source-path inventory appears at the end of this report.

## 4. Organiser Approval Workflow

Fresh setup requires exactly two owner-controlled invitations bound to two distinct eligible organiser addresses. Tokens are entered only in protected server settings and the intended person's sign-up form. Each email slot is consumed atomically. Setup seals permanently after two initial organisers. Detection of legacy local organisers seals the initial setup instead of exposing vacant public bootstrap positions.

Later registrants are applicants with no organiser permissions. Active organisers receive individual notifications. Either organiser can approve or reject; the first valid transaction resolves the request, records actor/time and updates notifications. A shared revision and account-query transaction prevent concurrent decisions from exceeding three active positions. Rejection leaves access denied. Approval reserves capacity before synchronising trusted claims; pending claims do not grant full privileges. Token refresh activates the dashboard.

Removing an organiser does not reopen bootstrap. Normal vacancies are filled through approval. A server-only owner UID allowlist provides an audited, capacity-checked emergency activation/removal route. The owner retains cloud-console recovery access. See ORGANISERS.md for configuration and operation details.

## 5. Local And Online Differences

| Component | Local default | Online testing |
| --- | --- | --- |
| Website | localhost:3001 | Approved HTTPS free subdomain; localhost:3002 for cloud-connected development |
| Firebase project | demo-oc-innsbruck | group1-testing only |
| Authentication | Emulator9099 | Cloud Email/Password |
| Database | Firestore emulator8080 | Firestore (default), europe-west3 |
| Storage | Emulator9199, existing references/limits | Private Supabase buckets in London; 10 MB original/evidence limits |
| Server authority | Loopback-only local adapters and local Admin transport | Verified Firebase ID tokens, trusted profile/claims, approved server credentials |
| Configuration | Existing .env.local | Separate ignored .env.online-test.local |
| Build output | .next | .next-online-test |
| Developer examples | Preserved locally | Blocked online |

Local and cloud data remain independent. No local user records, files or votes were copied into cloud services. Standard emulator server overrides are rejected online. Local credential-free registration uses the gRPC emulator transport; online functions prefer REST with approved certificate credentials. Polling remains ten seconds locally; online voting polls at sixty seconds only while visible, with explicit refresh also available.

## 6. Security Controls

Cloud backend verification checks token validity and revoked/disabled users. Trusted Firestore profiles control privileges; cloud JWTs must carry technical role `authenticated` and matching app_role. Clients cannot assign roles, approve themselves, create bootstrap metadata, write round state/results directly or publish private files.

The artifact review found that the Windows Netlify adapter copied the original `.env.local` into its generated server function folder. Nothing was deployed. All generated `.netlify` artifacts from that rehearsal were removed, including packaged copies; the original local configuration was preserved. Build launchers now remove server secrets from the build process environment, and the prepared workflow checks deployment artifacts for private files/known secret values before upload. A clean Linux CI checkout without local dotenv files is the recommended deployment source. Never bypass a failed privacy check.

Only sanitised proposal/round mirrors are publicly readable. Private profiles, evidence, ballots and unpublished counts stay protected. Cloud evidence downloads require an active organiser and expire after sixty seconds; signed links are bearer access until expiry. Unpublished image reads require ownership/organiser access. Public images must belong to a published project or authorised public ballot snapshot.

Storage INSERT grants are bound to UID, exact bucket/object, MIME/size and ten-minute expiry. No client listing, read, overwrite, upsert or delete policy is introduced. Actual bytes and decoded dimensions are checked before attachment, and round/owner/grant eligibility is rechecked transactionally. Abandoned files require bounded maintenance; no paid TTL or scheduler is used.

University ballots are created atomically once per UID. Public votes preserve once-per-browser cookie behaviour and add backend request limits. **Cookies do not establish one vote per person.** Free-tier denial of service remains possible; rate limits and no-billing plans do not guarantee availability against a determined attacker.

## 7. Verification Results And Failures

| Check | Actual result |
| --- | --- |
| ESLint | Passed |
| TypeScript strict check | Passed |
| Automated regression/unit tests | **313 passed across 47 files** after cloud activation helpers and public query correction |
| Default local production build | Passed on Node24 / Next16.4.5 |
| Follow-up online-configured Next production build | Passed after wallet removal on Node24 / Next16.4.5 with VERCEL=1, fictional public settings and no cloud credentials; this is not Vercel adapter/runtime verification |
| Organiser API/emulator integration | 12 grouped checks passed: invitations, applicant restrictions, both notifications, simultaneous approve/reject, fourth-organiser denial, vacancy approval, rejection, permanently sealed setup, direct escalation and invalid token denial |
| Voting/emulator integration | 9 grouped checks passed: single, approval, Borda, repeat denial, public cookie voting, publication locks, close/count/private review/publish, capped allocations/remaining funds and empty-draft deletion |
| Proposed cloud Firestore rules in separate emulator | 10 grouped access checks passed; no cloud rules were published |
| Browser checks | 6 grouped checks passed: work destinations, approval/status UI, notifications, EN/NL/de-AT at 375px/1280px, no horizontal overflow/missing keys/runtime exceptions |
| Deployment artifact privacy | Earlier adapter dotenv copy detected and removed. Latest online Next output passed the known-value/private-file scan (1,217 files, zero findings); no `.netlify` or `.vercel` adapter artifacts were generated or uploaded |
| Translation/brand review | 829 matching translation keys; no added colour/font/brand-token violations found in changed UI |
| Source/history credential scan | Final pattern scan enumerated356 source paths (including two now-deleted wallet paths) and8 main-history commits with zero findings; expanded public-release scan inspected563 blobs across all reachable local refs, with limitations/consent findings documented in PUBLIC-REPOSITORY-REVIEW.md |
| Netlify online-config build-only rehearsal | Next compilation and Node function packaging passed; **Windows middleware edge packaging failed** with a file-URL/module-path resolution error under CLI27.33.0 / Runtime5.16.13 |
| Approved cloud publication | Firestore rules/indexes published only to group1-testing; both indexes READY; existing indexes/data preserved |
| Live Firebase cloud / Supabase application | 10 grouped account/permission/voting API checks,9 grouped file checks and4 private-access/expiry checks passed with the synthetic dataset |
| Cloud-backed browser checks | 7 account/page/mobile groups plus3 original-image/direct-PDF/CORS/rendering groups passed; zero recorded runtime exceptions |
| Public hosting and external-device acceptance | **Not executed**; actual host build/runtime and public-release/deployment approval remain outstanding |

Tests used only synthetic identities and disposable emulator ports8085/8086/9095/9195 plus preview3107, never the existing application database. The Netlify rehearsal used fictional public configuration and no cloud credentials. A local Admin REST/emulator credential issue found during testing was corrected and the integration checks rerun successfully. Restored account sessions are also validated before opening Firestore streams, with regressions covering invalid credentials, delayed validation and stale callbacks. Initial test-selector/status-expectation issues were corrected before the reported passes.

The organiser/voting integration, proposed cloud rules, browser and adapter rehearsal rows above record the earlier implementation checks; they were not unnecessarily repeated in this follow-up. Unit/regression checks and source/history scanning were repeated after the follow-up fixes. SQL helper assertions and Linux packaging remain prepared but unexecuted.

### Service readiness

| Service/flow | Implemented evidence | Remaining live acceptance |
| --- | --- | --- |
| Firebase Email/Password and Firestore | Actual registration/login/claims, published rules, own/foreign-profile boundaries and both indexes verified | Host-side runtime/origins after approved deployment |
| Supabase private files | Real Firebase JWT uploads,10MiB boundaries, denial cases, browser CORS, private signed download and actual expiry verified | Owner confirmation of rollback SQL run/additional policies; host-side smoke test |
| Initial two organisers | Both invitation registrations completed with synthetic names; bootstrap sealed | Owner selects protected recovery UID and retains private login details |
| Third-organiser approval | Actual approval, claim refresh, duplicate-decision refusal, capacity denial and rejection passed | Broader concurrent/outage scenarios remain beyond this controlled sequence |
| Notifications | Both real organiser feeds, independent mark-read and browser requests page verified | No email/push integration is implemented |
| Local/online separation | Separate files, named apps, pinned projects, endpoints and outputs; actual cloud tests left emulators untouched | Inspect actual public-host runtime after approval |

Latest dependency audit: **0 production findings** after removing the unused Privy/viem wallet tree, including its transitive Zod/AppKit packages. Full audit: **14 findings (1 high,13 moderate)** in development-tool chains for OpenTelemetry, glob/minimatch, tar and uuid, reached through Firebase CLI tooling. The earlier23→10 production improvement is historical; all10 remaining production findings have now been removed at their source. No forced incompatible toolchain upgrades were used. A clean production audit does not replace permission testing, source review or runtime verification. Audit results describe the reviewed lockfile/database at review time.

## 8. Remaining Technical Blockers

1. Owner configuration, approved test-project policies/indexes, SQL rollback confirmation and live acceptance are complete. Owner recovery UID is now privately verified/configured and loaded; no live account-mutating recovery test was needed.
2. Actual Supabase JWT/file/privacy checks and browser CORS uploads passed. Longer-running outages, arbitrary cross-service failure recovery and hostile-load availability remain outside this short controlled acceptance scope.
3. Vercel native packaging/function runtime is unverified until separately authorised. Its Git path requires public team source release, which is not yet cleared. Netlify's Windows edge packaging failure remains a fallback-only issue; its prepared Linux workflow remains unrun. WSL was not installed.
4. Public release requires company/course redistribution permission, personal/asset consent and remote-content review. Remaining development-tool advisories require care in trusted CI; the production audit is now clean.
5. External-device QR voting, host secrets/scopes/origins, free-quota behaviour and rollback must be smoke-tested after an approved deployment. Live backup execution/restore has not been tested or performed.

## 9. Exact Owner Configuration Steps

Follow **MANUAL-STEPS.md** for the exact dashboard sequence, with SETUP.md for configuration details. Copy the protected template locally; do not send its values in chat. Browser-safe names are NEXT_PUBLIC_APP_ENV, NEXT_PUBLIC_FIREBASE_EMULATORS, NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_APP_ID, NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and NEXT_PUBLIC_APP_URL.

Server-only names are FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY, SUPABASE_SECRET_KEY, APP_ALLOWED_ORIGINS, ORGANISER_SETUP_INVITES_JSON and OWNER_RECOVERY_UIDS. Obtain/create privileged credentials only after separate owner approval. Do not grant project Owner/Editor to the runtime account. Firebase stays Spark; both buckets stay private and capped at10MB.

Approved cloud publication, acceptance/cleanup and protected owner recovery configuration are complete; do not repeat them unnecessarily. After separate public hosting approval, configure the exact HTTPS hostname/origins and perform the host-side smoke matrix. Keep Node24 and private credentials out of browser configuration; treat host build scripts as trusted because Vercel Production variables may be available to them. Follow FINAL-HANDOVER.md for the remaining sequence.

## 10. Repository Collaboration

Active branch remains **main**, with the approved cloud implementation committed/uploaded privately as **8a40fc65ea6312b8cff939b63064851ed072e60b**. The new automatic-hosting config/docs are uncommitted. No branch was created. Origin remains `https://github.com/opencharities-innsbruck/group-01.git`; team remains `https://github.com/IT-Project-Group1/group1_project.git`. Main still tracks origin/main. The existing pushboth alias remains configured but was not run. No remote was modified and neither repository received an upload.

Friends clone the private team repository using their own GitHub accounts, VS Code, Node24 and Java21; their own AI accounts are optional. Grant only needed repository permissions while retaining owner/admin/MFA/recovery control. Coordinate main-only changes and use fast-forward pulls; inspect divergent history and merge deliberately, never force-push. Authorised independent commands in the owner's workspace are `git push team main` and, with separate company approval, `git push origin main`. Do not automatically synchronise friends' work into the company remote. See CONTRIBUTING.md.

## 11. Proposed Free Hosting Configuration

Vercel Hobby with native Next hosting, a free vercel.app hostname, Node24 and Frankfurt functions is the proposed primary. Public team-repository Git integration is conditional on release permission/consent and explicit visibility approval. Automatic Git deployments are disabled in vercel.json; the owner approves/builds a reviewed main version manually. Friends collaborate through their own GitHub accounts; no paid host seats or shared login are assumed. Runtime secrets remain protected Production variables, but Vercel build code can access Production variables too: review trusted source before every build.

Netlify Free and its original manual Linux build/deployment workflows remain unchanged as fallback. They use public CI build variables and a final deployment token; do not execute them when evaluating Vercel. No workflow was run remotely. See DEPLOYMENT.md and MANUAL-STEPS.md for limits, exact dashboard steps and live acceptance checks.

## 12. Deployment Readiness Assessment

**Ready for continued cloud-connected testing on localhost3002 with the controlled synthetic dataset.** Live Firebase accounts/roles/rules, notifications, voting and Supabase files passed the recorded API/browser checks. This is not a publicly hosted or externally tested deployment: actual Vercel packaging/runtime, external-device QR testing, release permission and deployment approval remain outstanding. No public website URL was created.

## 13. Privacy, Licensing And Security Considerations

Use fictional identities/content initially. Unverified emails do not prove student eligibility. Public proposal text and existing team photos/assets need appropriate consent, licensing and company authorisation before external publication. Existing local private records must not be migrated or shared without permission. A private team repository does not waive company branding/licensing restrictions.

Keep ballots/evidence private, avoid collecting unnecessary information and agree on a retention date. Signed downloads are short-lived but not instantly revocable. PDF/image validation is not malware scanning. Account/organiser/hosting owners must retain MFA and recovery access. No real financial transactions occur. Git/source backups never substitute for protected database/file backups.

## 14. Costs, Reliability And January Shutdown

The design uses only Firebase Spark, Supabase Free and proposed Vercel Hobby (Netlify Free fallback), with included GitHub usage. No billing upgrade, payment card, paid domain, separate paid function service, paid image transformation, automatic recharge, paid backup/PITR or TTL is required. Free services can pause at limits; zero cost does not mean unlimited/guaranteed uptime. Keep this a non-commercial university prototype and review Hobby eligibility if its purpose changes.

At the checked provider limits: Firestore1GiB, 50kreads/day, 20kwrites/day, 20kdeletes/day and10GiB outbound/month; Supabase1GB storage,5GB uncached+5GB cached egress and possible pause after one inactive week; Netlify300monthly credits with a hard limit. Monitor dashboards and recheck before the January demo. Admin operations, rate counters and manual backups consume quota too.

BACKUP-AND-SHUTDOWN.md describes preserving final source, verified private local exports and an optional read-only cloud snapshot to ignored protected storage. The prepared helper deliberately excludes passwords/hashes/tokens and credentials; Auth metadata is not a password-restorable backup. No backup was executed. After the agreed January end date: close participation, take authorised backups, unpublish hosting, disable the workflow/revoke deployment tokens, deny client cloud access, revoke server credentials, review retention and only then consider resource deletion with explicit approval. Do not delete the existing local data or company resources.

## 15. Next Actions Requiring Separate Approval

Completed with approval: protected credential setup, invitations, test-project policy publication, controlled acceptance and scoped synthetic cleanup. Do not request approval again merely to repeat those unchanged completed steps.

1. Commit/push the reviewed source/workflow to the expressly authorised repository destination(s).
2. Resolve public-release blockers and explicitly approve team-repository visibility if selecting Vercel Git integration. Create/configure the owner-controlled Hobby project only after approval, then approve its initial deployment and focused host-side smoke test. Netlify fallback is separately optional, not an instruction to create both hosts.
3. Read/export private data for backup/migration, or later shut down/revoke credentials/delete resources under the January preservation procedure.

No approval for these remaining actions is assumed from the completed cloud acceptance/cleanup request. Owner recovery UID selection remains a protected owner configuration choice; no emergency privileges were silently assigned.

## Source File Inventory

Current changed/added/deleted source paths. Ignored secrets, emulator data, private browser profiles, verification fixtures and backups are excluded. This list describes the uncommitted working tree, not an uploaded release.

- `.env.example`
- `.env.online-test.example`
- `.github/workflows/deploy-online-test.yml`
- `.github/workflows/verify-online-test.yml`
- `.gitignore`
- `.vercelignore`
- `AGENTS.md`
- `CONTRIBUTING.md`
- `HANDOVER.md`
- `README.md`
- `app/[locale]/examples/layout.tsx`
- `app/[locale]/examples/privy/page.tsx` (deleted)
- `app/[locale]/layout.tsx`
- `app/[locale]/organiser-requests/page.tsx`
- `app/api/accounts/maintenance/route.ts`
- `app/api/accounts/recovery/route.ts`
- `app/api/accounts/register/route.ts`
- `app/api/online/image/route.ts`
- `app/api/online/proposals/route.ts`
- `app/api/online/schedule/route.ts`
- `app/api/online/voting/route.ts`
- `app/api/organisers/route.ts`
- `app/api/sandbox/[...path]/route.ts`
- `app/api/stripe/checkout/route.ts`
- `app/api/voting/public/route.ts`
- `app/api/voting/rounds/route.ts`
- `docs/cloud/ACTIVATION.md`
- `docs/cloud/BACKUP-AND-SHUTDOWN.md`
- `docs/cloud/COMMIT-PLAN.md`
- `docs/cloud/DEPLOYMENT.md`
- `docs/cloud/FINAL-HANDOVER.md`
- `docs/cloud/IMPLEMENTATION-REPORT.md`
- `docs/cloud/MANUAL-STEPS.md`
- `docs/cloud/ORGANISERS.md`
- `docs/cloud/PUBLIC-REPOSITORY-REVIEW.md`
- `docs/cloud/SETUP.md`
- `docs/cloud/supabase-storage-tests.sql`
- `docs/cloud/supabase-storage.sql`
- `eslint.config.mjs`
- `features/application-navigation/HeaderControls.tsx`
- `features/authentication/AccountContext.tsx`
- `features/authentication/AccountForm.tsx`
- `features/authentication/AccountPage.tsx`
- `features/organiser-approval/ApprovalWorkspace.tsx`
- `features/organiser-approval/NotificationLink.tsx`
- `features/organiser-approval/api-provider.ts`
- `features/organiser-approval/fixture-provider.ts`
- `features/organiser-approval/index.ts`
- `features/organiser-approval/logic.ts`
- `features/organiser-approval/provider.test.ts`
- `features/organiser-approval/provider.ts`
- `features/organiser-approval/server.ts`
- `features/organiser-approval/useNotifications.ts`
- `features/privy-wallet/PrivyDemo.tsx` (deleted)
- `features/project-proposals/ProposalWorkspace.tsx`
- `features/project-proposals/client.ts`
- `features/project-proposals/cloud-provider.test.ts`
- `features/project-proposals/cloud-provider.ts`
- `features/project-proposals/evidence-file.ts`
- `features/project-proposals/image-validation.ts`
- `features/project-proposals/online-files.test.ts`
- `features/project-proposals/online-server.ts`
- `features/project-proposals/prepare-image.ts`
- `features/project-proposals/round-action.ts`
- `features/round-schedule/client.ts`
- `features/round-schedule/cloud-provider.ts`
- `features/round-schedule/useRoundSchedule.ts`
- `features/student-voting/PublicVotingShare.tsx`
- `features/student-voting/PublicVotingWorkspace.tsx`
- `features/student-voting/RoundManager.tsx`
- `features/student-voting/RoundMenu.tsx`
- `features/student-voting/client.ts`
- `features/student-voting/cloud-provider.ts`
- `features/student-voting/cloud-store.test.ts`
- `features/student-voting/cloud-store.ts`
- `features/student-voting/delete-round.ts`
- `features/student-voting/index.ts`
- `features/student-voting/online-server.ts`
- `features/student-voting/public-server.ts`
- `features/student-voting/server-rest.ts`
- `features/student-voting/server.ts`
- `features/student-voting/useVoting.ts`
- `firebase.cloud.json`
- `firestore.cloud.indexes.json`
- `firestore.cloud.rules`
- `firestore.emulator.rules`
- `lib/account/destination.ts`
- `lib/account/fixture-provider.ts`
- `lib/account/index.ts`
- `lib/account/managed-provider.test.ts`
- `lib/account/managed-provider.ts`
- `lib/account/policy.ts`
- `lib/account/provider.ts`
- `lib/account/role-sign-in.ts`
- `lib/backend/admin.test.ts`
- `lib/backend/admin.ts`
- `lib/backend/client.ts`
- `lib/backend/http.test.ts`
- `lib/backend/http.ts`
- `lib/backend/owner-recovery.ts`
- `lib/backend/proposal-access.ts`
- `lib/backend/rate-limit.ts`
- `lib/backend/registration.ts`
- `lib/config/build.test.ts`
- `lib/config/build.ts`
- `lib/config/cloud-operations.mjs`
- `lib/config/deployment-safety.mjs`
- `lib/config/environment.test.ts`
- `lib/config/environment.ts`
- `lib/config/index.ts`
- `lib/config/launcher.mjs`
- `lib/config/launcher.test.ts`
- `lib/config/online-check.mjs`
- `lib/config/organiser-invitations.mjs`
- `lib/config/organiser-invitations.test.ts`
- `lib/config/server.ts`
- `lib/firebase/client.ts`
- `lib/proposal-source.ts`
- `lib/storage/reference.test.ts`
- `lib/storage/reference.ts`
- `lib/storage/server.test.ts`
- `lib/storage/server.ts`
- `messages/de-AT.json`
- `messages/en.json`
- `messages/nl.json`
- `netlify.toml`
- `next.config.ts`
- `package-lock.json`
- `package.json`
- `proxy.ts`
- `scripts/check-deployment-artifacts.mjs`
- `scripts/check-online-test.mjs`
- `scripts/cloud-backup.mjs`
- `scripts/online-test.mjs`
- `scripts/prepare-organiser-invitations.mjs`
- `storage.emulator.rules`
- `tsconfig.json`
- `vercel.json`
