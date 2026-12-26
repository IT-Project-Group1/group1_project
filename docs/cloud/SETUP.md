# Temporary Online Testing Setup

> Current operations (26 December 2026): use [FINAL-HANDOVER.md](FINAL-HANDOVER.md) for the existing deployed application, Elias/team workflow, owner recovery and final approval gates. The setup/import actions below are retained technical references, not instructions to recreate projects, reopen bootstrap, republish policies or change visibility. Actual Vercel plan/usage and organisation-repository eligibility still require dashboard confirmation; no paid upgrade is authorised.


**Current activation:** approved Firestore rules/indexes and owner-confirmed Supabase SQL are active; actual JWT/file/browser tests passed. Authorised cleanup left only the two intended organisers and no sample rounds/proposals/files. The app runs on localhost3002. Follow [FINAL-HANDOVER.md](FINAL-HANDOVER.md) for private login-file location, the remaining owner-recovery UID choice and deployment/colleague steps. Do not repeat completed setup or publish a public host without approval.

Prepared 22 December 2026. Target end date: approximately 14–21 January 2027. This is a controlled university prototype with simulated funding and unverified test identities, not an official student election service.

## Architecture

| Component | Default local environment | Online testing environment |
| --- | --- | --- |
| Website/backend | Next.js on localhost:3001, Node 24 | Dynamic Next.js host, Node 24 |
| Accounts | Firebase Auth emulator | Firebase Email/Password, group1-testing |
| Records | Firestore emulator | Firestore (default), Frankfurt |
| Pictures/evidence | Firebase Storage emulator | Supabase private buckets, London |
| Privileged operations | Existing local voting adapter plus trusted local registration/approval backend | Firebase Admin with verified ID tokens and trusted profiles |
| Public storage | Rule-controlled local images | Authorised backend image reads; no public buckets |

Cloud mode requires `NEXT_PUBLIC_APP_ENV=online-test`, emulator flag false and project ID exactly `group1-testing`. Standard emulator server environment variables are forbidden online. Separate named Firebase apps prevent reuse of local sessions. The default commands and `.env.local` are unchanged. No local accounts, exports or files are migrated automatically.

## Protected Configuration

Copy `.env.online-test.example` to ignored `.env.online-test.local` in the project root and edit it in VS Code. Do not send its values in chat, commit it, put it in a source ZIP or upload it as a static asset. Preserve the existing `.env.local`.

For the remaining dashboard sequence, use [MANUAL-STEPS.md](MANUAL-STEPS.md). The protected online file is present; credentials, Firebase Auth settings, client/backend roles and private Supabase bucket/file behaviour have now been verified live. [ACTIVATION.md](ACTIVATION.md) distinguishes actual API/browser passes from the separate rollback SQL/dashboard confirmation and future public-host acceptance.

| Variable | Obtain from / enter securely |
| --- | --- |
| NEXT_PUBLIC_APP_ENV | Keep online-test |
| NEXT_PUBLIC_FIREBASE_EMULATORS | Keep false |
| NEXT_PUBLIC_FIREBASE_PROJECT_ID | Keep group1-testing |
| NEXT_PUBLIC_FIREBASE_API_KEY | Firebase web application configuration, apiKey |
| NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN | Firebase web configuration, authDomain |
| NEXT_PUBLIC_FIREBASE_APP_ID | Firebase web configuration, appId |
| NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID | Firebase web configuration, messagingSenderId; this does not enable messaging |
| NEXT_PUBLIC_SUPABASE_URL | Supabase project URL, HTTPS |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Supabase key starting sb_publishable_; legacy/service-role/secret keys are rejected before compilation |
| NEXT_PUBLIC_APP_URL | http://localhost:3002 for local cloud testing; exact HTTPS Vercel URL when deployed (Netlify fallback) |
| FIREBASE_ADMIN_PROJECT_ID | Keep group1-testing |
| FIREBASE_ADMIN_CLIENT_EMAIL | Approved dedicated service-account email, server only |
| FIREBASE_ADMIN_PRIVATE_KEY | Approved service-account private key, server only; quote it and preserve escaped newline sequences |
| SUPABASE_SECRET_KEY | Approved project secret/service-role key, server only |
| APP_ALLOWED_ORIGINS | Exact comma-separated browser origins, no wildcards |
| ORGANISER_SETUP_INVITES_JSON | Two owner-issued email/token pairs, server only; see organiser guide |
| OWNER_RECOVERY_UIDS | Owner-controlled Firebase Auth UID allowlist, server only |

Firebase web configuration and Supabase publishable keys are browser-visible identifiers, not administrative credentials. Security comes from token validation, Firestore rules, private buckets and storage policies. `FIREBASE_ADMIN_*`, `SUPABASE_SECRET_KEY`, invitation tokens and recovery settings must never use a NEXT_PUBLIC prefix.

The owner must separately approve creating privileged credentials. Use a dedicated service account in **group1-testing only**, with Firestore record access and Firebase Authentication administration needed for custom claims/revocation; do not grant project Owner/Editor or access to the company project. Prefer narrowly scoped project roles and remove them after testing. No credential has been created by this implementation. Do not commit the downloaded credential JSON; copy only approved fields into protected settings, then store/delete the original securely.

## Firebase Steps Requiring Approval

1. Confirm Spark remains selected; do not enable Blaze, cloud Firebase Storage, Cloud Functions, managed backups, TTL or paid services.
2. Confirm Email/Password Auth and the (default) europe-west3 Firestore database. Add only the intended test hostname to Auth authorised domains.
3. Review `firestore.cloud.rules`, `firestore.cloud.indexes.json` and `firebase.cloud.json`. Do not deploy `firebase.json` or emulator rules to cloud.
4. After approval, an authorised Firebase CLI session can publish only the separate cloud rules/indexes:

   `npx firebase deploy --only firestore:rules,firestore:indexes --project group1-testing --config firebase.cloud.json`

5. Configure the approved server credentials and exact allowed origins at the host. Verify invalid, expired, disabled and revoked-user tokens are rejected by backend routes.
6. Create fictional test accounts through the app. No mailbox verification is required for these controlled identities. An eligible-looking email does not establish enrolment or mailbox ownership.

## Supabase Steps Requiring Approval

1. Keep both `project-images` and `supporting-documents` private, maximum 10 MB. Keep the configured MIME allowlists and versioning off.
2. Verify the Firebase third-party integration permits only group1-testing. No Supabase registration/password accounts are created.
3. Review existing `storage.objects` policies first; remove any broader policy only with approval. Policies combine permissively, so a broad existing policy would defeat the restrictive policy.
4. Review and, after approval, run `docs/cloud/supabase-storage.sql` in the project SQL editor. It creates a minimal private grant table and one INSERT policy. Firebase UIDs are text; never use UUID-only auth.uid() for them.
5. The backend reserves one exact object name for one UID/purpose/proposal, with a ten-minute grant. Client uploads use the Firebase JWT with custom `role=authenticated` and separate app_role. No client list/read/update/delete/upsert policy is granted.
6. Final attachment rechecks owner, grant expiry/state, active round, submission permission and actual bytes. Images are decoded server-side with a pixel limit; PDFs require signature/end marker. This is format validation, not malware certification.
7. Test a genuine Firebase JWT upload against the actual Supabase policy. Policy metadata semantics and MIME/size checks must be verified in the authorised cloud before deployment is considered ready. No live policy test is claimed yet.

The SQL now handles both metadata phases used by the upstream Storage uploader: `contentLength` during the permission probe and `size` after upload. Actual size takes precedence if both exist, and missing/malformed lengths fail closed. After publication approval, the rollback-only `supabase-storage-tests.sql` checks helper behaviour; the actual Storage API/JWT tests are still required. See the [upstream uploader](https://github.com/supabase/storage/blob/master/src/storage/uploader.ts).

## Upload And Privacy Behaviour

Original pictures up to 10 MB are decoded in the browser, limited to 20 million input pixels, reduced to at most 1600 pixels per side without enlarging and compressed towards 300–500 KB. Only the optimised file is uploaded. Small images can be below the target; detailed images may remain above it, within the 2 MB stored-image ceiling. Evidence supports PDF/JPEG/PNG/WebP up to 10 MB online. Local limits and old Firebase references remain supported.

Private evidence is fetched only by active organisers through a 60-second authorised download URL; URLs are bearer access until expiry and must not be shared. Downloads use attachment disposition. Unpublished pictures require owner/organiser access. Published picture routes look up the authorised published proposal or frozen public ballot snapshot; arbitrary file paths do not grant reads. Public mirrors contain proposal/round content only, without creator UIDs, private profiles, evidence or ballots. User-entered text can still contain personal information: use fictional content and review before publishing.

Abandoned upload grants expire after ten minutes. Automatic cleanup runs for the upload owner on later upload reservations; owner-only maintenance can clean expired grants/files and rate counters. There is no paid scheduler or TTL. Some abandoned files can remain until maintenance runs. Signed downloads can remain usable for at most their short expiry after role removal.

## Local Verification Isolation

Normal development uses Auth9099/Firestore8080/Storage9199 and website3001. Isolated verification may set server-only LOCAL_ADMIN_AUTH_HOST, LOCAL_ADMIN_FIRESTORE_HOST and LOCAL_ALLOWED_ORIGINS to explicit loopback verification endpoints, use a temporary browser profile and redirect browser SDK requests to matching verification ports. These are never cloud settings or hosted credentials. Do not reset/export/import the real emulator workspace for testing.

## Readiness

The cloud remains deny-all until separately approved setup. The presence of source files or a successful mock/local test does not prove a live cloud deployment. Finish the live permission matrix, real host adapter build, direct storage upload/download and external-device QR checks before inviting testers. See the implementation report for actual verification results.
