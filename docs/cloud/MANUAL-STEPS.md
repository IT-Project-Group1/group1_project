# Remaining Dashboard Steps — Temporary Testing

**Activation update:** approved Firestore rules/indexes and owner-confirmed Supabase SQL are active; live acceptance and authorised synthetic cleanup are complete. Two intended organisers remain; no sample rounds/proposals/files remain. The app runs on port3002. Use [FINAL-HANDOVER.md](FINAL-HANDOVER.md) for results/private login-file location, owner-recovery UID choice and exact colleague/deployment steps. The broader hosting/public-release gates below remain pending; do not repeat completed setup.

Updated 22 December 2026. Target shutdown: approximately 14–21 January 2027.

These are instructions for the owner, not actions already performed. **Vercel Hobby is the proposed primary host; Netlify Free remains a fallback.** Keep Firebase Spark, Supabase Free and included GitHub usage. Do not select trials/upgrades, automatic top-ups, paid add-ons or a paid domain. No production/company project is involved. Public source release is blocked until [PUBLIC-REPOSITORY-REVIEW.md](PUBLIC-REPOSITORY-REVIEW.md) is resolved and visibility is explicitly approved.

## 1. Protected Local Configuration

1. In VS Code, open the project root and copy `.env.online-test.example` to `.env.online-test.local`. Do not replace `.env.local`.
2. Enter the saved Firebase web configuration and Supabase project URL/publishable key in the corresponding NEXT_PUBLIC fields. The Supabase browser key must start with `sb_publishable_`; never enter a secret/service-role key there. Validation now runs before Next compiles browser bundles.
3. Keep the online environment flag, disabled emulators and project ID exactly as supplied in the template. Use `http://localhost:3002` as the app URL for cloud-connected local testing; the deployed site needs its exact HTTPS origin without a path, query or credentials.
4. Enter approved server values only after the owner authorises their creation/use. Keep all private values out of chat, Git, screenshots, workflow variables and build artifacts. The online configuration file is ignored.

## 2. Firebase And Google Cloud Dashboards

1. Open Firebase Console and select **group1-testing**, not a company project. Confirm the plan is **Spark**.
2. Under Authentication > Sign-in method, confirm Email/Password is enabled. No email verification, SMS or university SSO integration is required for fictional controlled-test identities.
3. Under Project settings > General > Your apps, select the registered web app and use its web SDK values in the public configuration. Do not copy a service-account JSON into any public field.
4. Under Firestore Database, verify database **(default)** and location **europe-west3**. Keep the current deny-all rules until publication is explicitly approved. Review `firestore.cloud.rules`, `firestore.cloud.indexes.json` and `firebase.cloud.json` before applying them. Never publish `firestore.emulator.rules` to cloud.
5. After explicit credential approval: in the Google Cloud Console for **group1-testing**, open IAM & Admin > Service Accounts. Create a dedicated runtime service account and grant only **Firebase Authentication Admin** (`roles/firebaseauth.admin`) and **Cloud Datastore User** (`roles/datastore.user`) for this testing project. Do not grant Owner/Editor or company-project access. These roles cover trusted account claims and application records; the human publishing rules uses their separately authorised account.
6. Only after approval, open that service account's Keys > Add key > Create new key > JSON. Enter `client_email` and `private_key` in the protected server settings, with FIREBASE_ADMIN_PROJECT_ID=group1-testing. Secure/remove the downloaded JSON outside source control. No key is created by merely following the source-code setup.
7. Once the hosting URL is known, add that hostname under Authentication > Settings > Authorised domains. Include localhost only if it is needed for the separate port3002 cloud-connected test. Keep emulators on the demo project.
8. After policy publication approval, the authorised CLI command is `npx firebase deploy --only firestore:rules,firestore:indexes --project group1-testing --config firebase.cloud.json`. Review the target shown by the CLI before proceeding. Wait for indexes to finish building. Do not use a command enabling Hosting, Functions, cloud Storage or billing.

## 3. Supabase Dashboard

1. Select the **IT-Project / group1-testing** Free project in London. Under project/API settings, confirm the project URL and the **publishable** API key for browser configuration.
2. Under Authentication > Third-party Auth, verify the Firebase integration is enabled for **group1-testing**. Do not create a second Supabase password/registration system.
3. Under Storage, inspect both buckets: **project-images** and **supporting-documents** must remain private, maximum10MB, with object versioning disabled. Images allow JPEG/PNG/WebP; evidence allows PDF/JPEG/PNG/WebP. Do not enable paid transformations.
4. Inspect existing policies on storage.objects. There must be no broader anonymous/authenticated read, list, INSERT, UPDATE or DELETE policy for these buckets. Policies combine permissively; the narrow application policy cannot cancel a broader one.
5. After explicit SQL/policy approval, run the reviewed contents of `docs/cloud/supabase-storage.sql` in SQL Editor. Do not run it in another project. It creates a private exact-path grant table, one permission helper and an INSERT-only storage policy. The revised helper handles both Supabase pre-upload `contentLength` and completed-object `size` metadata.
6. After approval, run `docs/cloud/supabase-storage-tests.sql`. It creates a synthetic grant inside a transaction, checks helper permissions and rolls back. It does not create stored files or verify the actual third-party JWT gateway. If a query stops on an assertion, issue ROLLBACK and check that `verification-upload-grant` was not retained.
7. After credential approval, retrieve the project **secret/service-role** key into SUPABASE_SECRET_KEY in protected server settings only. Do not put it in a NEXT_PUBLIC field, GitHub build variable or source file. Do not enable billing to obtain an optional feature.
8. Live acceptance is still required: use an actual Firebase test user's refreshed JWT to upload an allowed image/document; verify a different UID/path, expired grant, wrong MIME/size, applicant and anonymous request are denied. Confirm listing/upsert/delete/private reads are denied. Confirm the application can attach only while submissions remain open, and organisers can retrieve evidence through the short-lived backend link. A SQL helper test is not a substitute for these Storage API checks.

## 4. GitHub Team Repository

**Vercel path:** obtain written company/course permission to release this starter, assets and API contract; resolve portrait/screenshot/Git-identity consent and any history findings first. Do not change visibility yet. After separate approval, Settings > General > Danger Zone > Change repository visibility > Public applies only to **IT-Project-Group1/group1_project**. Making this public exposes all reachable history and public artifacts, not just the current source. Never apply this to the company repository. Review GitHub branches/tags/releases/Actions logs/artifacts/issues separately; local source scanning cannot verify remote-only material. Preserve both remotes. Friends receive appropriate GitHub access, not Vercel passwords. Native Vercel builds do not need Netlify Actions secrets; the instructions below concerning Netlify workflows are fallback-only.

1. Open **IT-Project-Group1/group1_project** > Settings > Collaborators and teams. Grant trusted friends the minimum repository access needed. Keep organisation ownership, repository Admin, MFA and recovery under the owner. Never share personal GitHub or AI logins.
2. Settings > Actions > General: allow the required actions/workflows and keep default workflow permissions read-only. Do not enable paid usage. Check included private-repository minutes and cache/storage usage in the organisation's billing/usage pages.
3. The new **Verify Online Testing Build (No Deployment)** workflow is `.github/workflows/verify-online-test.yml`. It uses Linux/Node24, fictional public settings, no secrets, no cloud credentials and no deploy command. It builds the exact reviewed lockfile, runs checks, packages the Netlify Node/edge functions and scans artifacts.
4. The workflow exists locally only until the owner approves a commit/push to **team/main**. Do not push it to the company repository as part of this verification. No workflow has been triggered by this inspection.
5. After that separate upload/run approval: Actions > Verify Online Testing Build (No Deployment) > Run workflow > main. Save the run URL/result privately. A pass establishes Linux build/packaging/privacy checks only; it does not establish live cloud functionality or a clean dependency audit. Do not upload `.env` files or private build artifacts to ChatGPT.
6. Only after deployment setup approval, enter the actual public NEXT_PUBLIC fields as repository **Variables** under Settings > Secrets and variables > Actions. The separate deployment workflow uses those values. Add only the temporary approved NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID as Actions **Secrets**; keep Firebase/Supabase private runtime credentials in the host.
7. Anyone who can modify workflow/source code may misuse the deployment token. Trust those writers, review workflow edits, do not use pull_request_target and revoke the temporary token at shutdown. Keep the existing origin/team remote arrangement and main-only preference unchanged.

## 5. Vercel Dashboard — Proposed Primary

These steps require separate approval for account/project creation, credential use, publication and deployment. They were not executed here. The first import Deploy button is a real deployment; stop before it until approval covers that action.

1. Owner signs in to Vercel with their own GitHub account and MFA. Select **Hobby**, no Pro trial/card/paid seats. Keep the work an unpaid university test, not a company production service; confirm eligibility if its use changes.
2. Resolve and approve public release first. Authorise the Vercel GitHub App for **only the team repository** where the dashboard allows repository selection. Do not grant the company repository. The private organisation repo cannot use Hobby Git integration; do not pay to bypass this.
3. Add New > Project > import **IT-Project-Group1/group1_project**. Choose owner Hobby scope, a fixed project name/free vercel.app hostname, root `./`, Framework **Next.js**, install `npm ci`, build `npm run build`. Leave Output Directory at the framework default so Next's `.next-online-test` is detected. No static-export override. Check `vercel.json` has Git deployment disabled and region fra1. Select Node24.x in Build/Deployment settings; the package engine also restricts24.
4. Before any build, enter every public field from `.env.online-test.example` for **Production only**: NEXT_PUBLIC_APP_ENV=online-test, NEXT_PUBLIC_FIREBASE_EMULATORS=false, NEXT_PUBLIC_FIREBASE_PROJECT_ID=group1-testing and the saved Firebase web/Supabase publishable values. NEXT_PUBLIC_APP_URL must be the fixed `https://<chosen-project-hostname>` origin, without paths or trailing query. Use the actual assigned hostname, not a random preview URL. Leave optional sandbox/Stripe/wallet fields unset.
5. After credential approval, add FIREBASE_ADMIN_PROJECT_ID=group1-testing, FIREBASE_ADMIN_CLIENT_EMAIL, FIREBASE_ADMIN_PRIVATE_KEY, SUPABASE_SECRET_KEY, APP_ALLOWED_ORIGINS, ORGANISER_SETUP_INVITES_JSON and OWNER_RECOVERY_UIDS as protected **Production** environment variables. Enter the private key using proper newlines or escaped `\n` supported by the application. Do not upload the JSON credential file. Mark secrets sensitive where offered. Do not copy runtime values to Preview/Development, public fields, GitHub variables or chat. Vercel may expose Production values to Production build code as well as runtime; source/build changes must be trusted.
6. Firebase > Authentication > Settings > Authorised domains: add the chosen vercel.app hostname. APP_ALLOWED_ORIGINS must contain only the exact intended HTTPS origin. Apply reviewed cloud Firestore/Supabase policies only after the separate publication approval described above; never substitute emulator rules.
7. Check the release review, company permission, current tests/dependency results, exact commit and policy/index readiness. **Only after explicit deployment approval**, confirm the initial Deploy. If the assigned hostname differs, correct both public URL and allowed origin, Firebase domain and then redeploy after approval; NEXT_PUBLIC values are baked into the build.
8. Project Settings > Git: confirm team repository/main, with automatic Git deployments disabled by `git.deploymentEnabled=false`. Verify no deploy hooks or automatic company-repo integration exists. Project Settings > Deployment Protection: keep previews protected; allow external access to the intended Production test URL only when approved. Do not buy an add-on to share testing access. Project Settings > Functions: confirm24.x runtime and the single Frankfurt region. No Netlify runtime variables are needed.
9. After initial setup, friends work with their own GitHub accounts and the agreed main-only coordination. No Vercel team seats/login sharing required. For each later **approved** deployment, owner opens Deployments > Create Deployment, selects the reviewed main commit/branch and checks the Production target and commit before confirming. Do not assume a push deploys automatically. Do not give outsiders a hook/token or build unreviewed fork code with credentials.
10. Run the live acceptance matrix in DEPLOYMENT.md. Confirm Admin operations, native sharp image validation, direct10MB Supabase uploads, signed evidence links, applicant restrictions, both organiser notifications and external QR. Monitor Vercel Usage, Firebase and Supabase quotas. Stop at limits; never upgrade or enable billing as a fix.

No linked Vercel build, host runtime or dashboard settings are claimed verified. This is the ordered setup plan for an approved clean checkout, not a completed deployment.

## 5a. Netlify Dashboard — Optional Fallback Only

1. After hosting approval, create one **Free** manual site under owner control, without linking the private GitHub organisation repository. Free does not include that native integration or Developer seats. Use the free netlify.app hostname and retain the owner login/MFA.
2. Confirm project/site visibility allows external testers when approved; Free sites may initially be private to the owner. Do not buy password protection, a domain or a paid seat as a workaround.
3. In Project configuration > Environment variables, enter the real online public configuration and exact HTTPS app origin. Put FIREBASE_ADMIN_*, SUPABASE_SECRET_KEY, APP_ALLOWED_ORIGINS, ORGANISER_SETUP_INVITES_JSON and OWNER_RECOVERY_UIDS in function/runtime scope wherever available. Do not connect host-side Git builds carrying private credentials. The prepared Linux CI builds offline using public values only.
4. Set NODE_VERSION=24 and AWS_LAMBDA_JS_RUNTIME=nodejs24.x in the dashboard. The latter must not be set only in netlify.toml. A live function must still be checked after deployment.
5. APP_ALLOWED_ORIGINS should contain only the exact intended HTTPS origin(s). Any preview URL requires explicit configuration too. Do not use a wildcard or assume a production configuration permits every random preview hostname.
6. Configure exactly two protected setup invitations as described in ORGANISERS.md, bound to the intended organiser addresses. Use high-entropy private tokens generated only with owner approval. Complete bootstrap before inviting other testers. The owner recovery UID must identify a recoverable, owner-controlled Firebase account, not an email string.

   For a fresh project, that UID may not exist yet. After approved cloud setup, create the initial owner organiser through the controlled app, copy its UID from Firebase Authentication > Users, then set OWNER_RECOVERY_UIDS and redeploy configuration if the host requires it. Do not invent a UID or expose a public recovery shortcut.
7. After approval, create a temporary personal deployment token for the dedicated testing account and copy its value to the team repository's NETLIFY_AUTH_TOKEN secret. Project/site ID from Project information becomes NETLIFY_SITE_ID. Do not paste either into chat. Do not create a token for the company hosting account.
8. Run the separate deployment workflow only after the Linux verification passes, residual dependency risks are reviewed, cloud policies/indexes are applied and deployment is explicitly approved. Type its DEPLOY-TESTING confirmation. A successful build alone is not deployment approval.
9. After an approved deployment, test an external-device QR link, correct Node runtime, all account roles, uploads/privacy, notifications, voting and publication. Watch Netlify credits, Firebase quota and Supabase storage/egress. Stop and wait for quota reset rather than enabling a paid plan.

## 6. End Of Testing

Agree on a date within approximately 14–21 January 2027. Follow BACKUP-AND-SHUTDOWN.md: close participation, take authorised private backups, pause/unpublish the chosen Vercel site (or Netlify fallback), disable/revoke deployment access, revoke testing credentials, restrict cloud policies and review retention. Resource deletion requires explicit approval after backups. Preserve the source and local emulator export independently. No shutdown or backup has been scheduled/executed automatically.

## Verified References

- [Vercel Next.js support](https://vercel.com/docs/frameworks/full-stack/nextjs)
- [Vercel Hobby allowances](https://vercel.com/docs/plans/hobby)
- [Vercel public repository collaboration](https://vercel.com/docs/deployments/troubleshoot-project-collaboration)
- [Vercel environment configuration](https://vercel.com/docs/environment-variables)
- [Firebase Admin setup](https://firebase.google.com/docs/admin/setup)
- [Supabase Firebase integration](https://supabase.com/docs/guides/auth/third-party/firebase-auth)
- [Supabase Storage limits](https://supabase.com/docs/guides/storage/uploads/file-limits)
- [Supabase uploader metadata stages](https://github.com/supabase/storage/blob/master/src/storage/uploader.ts)
- [Netlify runtime settings](https://docs.netlify.com/build/functions/configuration/)
- [Netlify Free/private-organisation limits](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/)
