# Online Testing Activation — Live Functional Checks Passed

Updated 22 December 2026. Target project: **group1-testing** only. The app is cloud-connected on **http://localhost:3002/en**, bound to127.0.0.1. This is not a public deployment. Existing localhost3001/emulator data remain separate.

## Current activation status

The owner explicitly approved the reviewed Firestore rules/indexes and Supabase migration/rollback tests. After private owner reauthentication, the Firebase CLI successfully published the unchanged reviewed files exclusively to **group1-testing**, using **firebase.cloud.json**, non-interactive mode and no `--force`. Index snapshots changed from0 to2; both new composite indexes were independently checked as **READY**. No pre-existing index or data was deleted. Runtime IAM roles were not broadened.

The first attempt had stopped before deployment due to expired/missing CLI login. That blocker is resolved; no further login/publication is needed for these unchanged files.

The owner confirmed both approved Supabase SQL files executed successfully, exactly one INSERT-only storage policy named **exact unexpired Firebase upload**, no conflicting policies and zero remaining synthetic SQL test grants. Actual Firebase-JWT helper/upload, denial, private-read and signed-download checks also passed. Both buckets remain private with10MiB limits and intended MIME types. The dashboard confirmation is owner-provided; the HTTP behaviour was independently exercised. No database-management credentials were supplied to the assistant.

## Verified now

- Protected configuration parses; Firebase service-account credentials access Auth and Firestore. Email/Password is enabled. Controlled registrations now exist; bootstrap is sealed after the two configured invitations.
- Supabase backend key reads the intended two private buckets; both enforce10MiB and the intended MIME types. The browser publishable key is accepted.
- Anonymous access to the private Firestore setup record returns403.
- `public.upload_grants` is reachable; real Firebase JWTs are accepted by the scoped helper and Storage API. Allowed owner uploads pass; other users, applicants, anonymous requests, wrong paths/MIME/size and upserts fail. Anonymous/authenticated clients cannot read the grant table.
- `.env.online-test.local` is ignored/untracked. Two confirmed-email invitations were generated into this file, with an ignored private copy at `.secrets/organiser-invitations.json`. Neither tokens nor service credentials were printed. Current online build artifacts passed the protected-value/private-file scan before activation; repeat it before any approved upload.
- Owner recovery is now explicitly configured for the owner's selected retained account, using its verified Firebase UID in the protected online file. The online-only server was restarted. Both Auth records and organiser profiles are unchanged; no recovery activation/removal was attempted and no UID value was added to source.
- Source validation last passed lint, typecheck,313 tests/47 files and the isolated production build. Live API checks now cover controlled registration/login/claims, own-profile access and escalation denial, applicant restrictions, both notification feeds/independent read state, third-organiser approval, duplicate decisions, capacity and rejection.
- Live rounds exercise single, approval and ranked voting, published locks, submission/voting gating, duplicate-ballot denial, private counts, separate result publication, capped allocations and remaining-budget reconciliation. A student's own published-proposals composite query works.
- Actual browser checks pass for organiser/student login and work destinations, requests, proposals, voting/results, profile and375px layout without runtime exceptions. The real browser form successfully submits an original JPEG and10MiB PDF directly through Supabase CORS; conversion/resizing to WebP and published-picture rendering work.
- Actual10MiB PDF uploads/downloads work; a10MiB-plus-one reservation is denied. Unpublished image reads are owner/organiser-scoped, evidence URL issuance is organiser-only, direct private reads/listing are denied and published images are served through the app while buckets remain private.
- A real60-second signed document URL was allowed initially and refused after65seconds. Anonymous raw image/document reads, client grant-table access and an invalid Firebase token were denied. Signed URLs remain transferable bearer access during their short valid lifetime.

## Controlled test records and private credentials

The two configured invitation-bound addresses were registered with **synthetic profile names** and randomly generated test passwords. Additional synthetic accounts exercise third-organiser approval, fourth-applicant rejection/capacity and two students. Bootstrap slots are intentionally consumed/sealed. Passwords were not printed or sent by email.

Open `.secrets/organiser-logins.json` **privately in VS Code** for the two retained organiser login details. Never share that file in chat/Git/source archives. The redundant verification-account file and passwords for the removed accounts were deleted. Protected configuration remains ignored. The registration instructions below document a completed workflow; use sign-in for the retained accounts rather than creating duplicate first organisers.

After explicit owner cleanup authorisation, only this run's5 synthetic rounds,8 proposals with ballots/results,4 uploaded files and4 extra temporary accounts were removed through scoped checks. The two intended organisers remain active and bootstrap stays sealed. Focused post-cleanup reads confirm exactly2 Auth users,0 rounds/proposals, no active round, no upload grants and both buckets private. The temporary isolated browser profile, synthetic local upload files and redundant test-login file were removed. Nonsecret acceptance summaries remain ignored for audit; original local emulator data/configuration were untouched. Do not rerun the one-off seed/test scripts against the cleaned environment.

Final deployment and colleague instructions are in [FINAL-HANDOVER.md](FINAL-HANDOVER.md). Public repository release, source commit/push and public hosting still require separate approval.

## First two organisers — completed setup reference

Open `.secrets/organiser-invitations.json` **privately in VS Code**. Each object has the exact application fields `email` and `token`. The environment setting contains the same two-object JSON array wrapped in single quotes. Do not copy tokens into chat, screenshots, Git or browser URLs.

The selected domain is `@organisors.uibk.ac.at`; a spelling correction was confirmed before generating. No email was sent. Give each recipient only their own invitation through an approved private channel.

After policy publication, each person opens `http://localhost:3002/en/sign-up?role=organiser`, enters their own first/last name, the bound email, their privately chosen password, consent and their matching setup invitation. Do not create the first users manually in Firebase Console: app registration also creates trusted profiles/claims and consumes the invitation. After the second registration bootstrap seals permanently. Keep the unused invitation if only one person has completed setup.

After the owner signs up, use Firebase Authentication > Users to find that owner's UID and enter it in OWNER_RECOVERY_UIDS in the protected online file. Restart port3002 to load the change. Never put a Firebase ID token, password or service key in this field. Do not remove invitation settings until both slots have been consumed.

For a separate fresh setup only, `node scripts/prepare-organiser-invitations.mjs` prompts for two eligible addresses, generates32-byte random tokens and writes the actual protected format without printing them. It refuses to overwrite existing invitations. Do not run it again to rotate or reopen this bootstrap.

## Exact publication request

**These exact actions were explicitly approved for group1-testing.** Firestore publication is complete; Supabase functionality and the owner's rollback-test/policy-inventory confirmation are recorded. Do not republish unchanged files unnecessarily. No company resources, emulator rules/data, repository uploads, public hosting or billing changes are included.

Reviewed SHA256 fingerprints (re-review if these change):

| File | SHA256 |
| --- | --- |
| firestore.cloud.rules | F224729E80ADECF5AB84AC32EC2E7AE95B45085C242D920248024385BD664088 |
| firestore.cloud.indexes.json | EC184332CD7389B65A2645EF2EDFF1E2732B88084BD6E65C9A1219994B03F44C |
| docs/cloud/supabase-storage.sql | 776C31A9F70B1DB0C4EDB452A835CD7CC5D2652DE539CAF80EEA7FBA9F7AB75F |
| docs/cloud/supabase-storage-tests.sql | 541FE815CFB41AAC4614B11B27BF3E462B67C5535C1AEA89276A39F776FA7CDC |

### A. Firestore cloud rules and two indexes

Review `firestore.cloud.rules`, `firestore.cloud.indexes.json` and `firebase.cloud.json`.

The rules permit sanitised published proposals/round mirrors, own profile reads/name edits, organiser proposal access and scoped organiser requests/notifications. Clients cannot write roles, ballots, results, bootstrap state, audit records or upload grants. Those writes stay behind verified backend operations. The two composite indexes serve creator/status proposal queries and owner/expiry upload cleanup.

From the project root, using the **human owner's authorised Firebase CLI login**, the exact publication command is:

```powershell
npx firebase deploy --only firestore:rules,firestore:indexes --project group1-testing --config firebase.cloud.json
```

Do not use `--force`, delete pre-existing indexes, change the target or broaden runtime service-account permissions. If the CLI requests login, complete it privately. The runtime's Firebase Authentication Admin/Cloud Datastore User roles do not automatically grant rules-publication authority. Wait until both indexes show Enabled/Ready before acceptance tests. No Firebase Hosting, Functions, cloud Storage or billing command is involved.

### B. Supabase private storage migration

In **IT-Project / group1-testing** > Storage > Policies, inspect both buckets for existing broad policies. The narrow policy does not override other permissive policies. Report any broader read/write policy before making unrelated changes.

After approval, open SQL Editor and run exactly `docs/cloud/supabase-storage.sql` in this testing project. It creates:

1. RLS-enabled private `public.upload_grants`, with no client table access and service-role backend access.
2. A scoped SECURITY DEFINER boolean helper with an empty search path and exact Firebase issuer/audience/role/UID, object, MIME/size and expiry checks.
3. One authenticated INSERT-only policy named `exact unexpired Firebase upload`, replacing only that same named policy if it already exists.

No anonymous/public bucket access, SELECT/list, UPDATE/upsert or DELETE policy is added. Bucket privacy/10MiB limits remain. Existing differently named policies are not automatically deleted. Standard upload probes use `contentLength`; completed metadata uses `size`, with actual size taking precedence.

No Supabase database password or management token was supplied, and the application's secret key cannot run arbitrary schema migration SQL through the Storage API. This SQL action is therefore an **owner dashboard action**; do not send extra credentials in chat.

### C. Policy helper checks

After migration approval, run `docs/cloud/supabase-storage-tests.sql` in the same SQL Editor. It creates one synthetic grant within a transaction, checks ownership/role/path/MIME/length/expiry and **rolls back**. It creates no storage files. If an assertion stops execution, issue `ROLLBACK;` and report only the assertion label. These tests do not replace actual JWT/Storage HTTP tests.

## Reusable acceptance checklist

1. Register/sign in the two intended organisers through the application with their invitations; verify claims, work destinations, logout/relogin and bootstrap sealing.
2. Register the intended third organiser as applicant without an invitation; verify no management access, both existing organisers' unread notifications, independent mark-read and approval/rejection/claim refresh. Approval changes account state: use a designated test applicant and record the intended decision rather than toggling real people experimentally.
3. Register a designated student, submit a project with an optimised picture and private PDF, verify authorised evidence access and denied student/anonymous reads, cross-owner paths, expiry and10MiB boundaries. Keep test files/content nonpersonal.
4. Create a clearly named testing round, review/publish projects, close submissions, open each voting method in a separate round, verify one authenticated vote per round, close/count/private review/publish and request-capped allocations/remaining funds. No automatic deletion of testing records is authorised.
5. Test actual Firebase JWT third-party authentication against Supabase, public approved pictures and private document signed URLs; test invalid/expired/revoked/disabled credentials and applicant denial. A successful Admin service connection does not prove client security policies.

These actions create test identities/records and consume free quota. The current successful checks used only the controlled synthetic dataset described above; earlier read-only connectivity checks alone did not establish them. Keep passwords private and record actual results. Private signed URLs remain bearer access until expiry; PDF validation is not malware scanning, and test email domains do not establish enrolment/mailbox ownership.

## Hosting afterwards

Follow MANUAL-STEPS.md's Vercel section only after local cloud-connected acceptance succeeds. Vercel Hobby's public organisation-repository path still requires company redistribution permission, personal/asset clearance and explicit visibility/upload/deployment approval. `vercel.json` keeps automatic Git deployment disabled. If public release is not cleared, retain the private repository and the Netlify manual fallback; it still needs its separate Linux packaging check and deployment approval. Neither route requires a paid plan.

Use only a clean approved checkout, Node24, exact Production app URL/allowed origin and protected server variables. Do not upload `.env.online-test.local`, `.secrets`, emulator data or existing build caches. Preserve the January14–21 backup/shutdown process in BACKUP-AND-SHUTDOWN.md.
