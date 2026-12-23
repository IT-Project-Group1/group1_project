# Firebase Admin production-runtime repair

Initially prepared 23 December 2026 in group-01. The owner subsequently approved commit 16248dfca08c12eac769aa8b4e72df472ae944fc and a push exclusively to team/main. Vercel reported a successful automatic deployment and 16 production API checks passed. No cloud account reset, policy, storage, ballot or proposal mutation was performed.

## Root cause and evidence

The supplied Vercel trace identifies native CommonJS require() loading an ESM-only JOSE module through an externalised Firebase Admin Auth dependency. Installed and locked versions agree: firebase-admin 14.7.0 -> jwks-rsa 4.1.0 -> nested jose 6.3.1. jwks-rsa src/utils.js uses synchronous require('jose'); JOSE is type=module. Next.js 16.4.5 automatically externalises firebase-admin, leaving native module interoperation to the function runtime.

Plain Node 24.24.0 loads the dependency by default. The same Node with --no-experimental-require-module reproduces ERR_REQUIRE_ESM. The original online production build started successfully, but all four affected API GET requests returned 500 under that strict runtime. Therefore compilation and the development server alone were insufficient checks.

This confirms the dependency/loader incompatibility. The exact deployed Node version and why native require(ESM) is unavailable in that function remain unverified: the requested dashboard/build-version fields were not supplied. It would be inaccurate to claim that Vercel definitely sets a particular Node flag.

## Selected repair

Use Next's supported transpilePackages configuration for firebase-admin, jwks-rsa and jose. This opts the chain into compilation/bundling instead of its default runtime externalisation. Do not list these packages in serverExternalPackages. No authentication code or library implementation is patched.

The repaired route NFT traces contain zero raw Firebase Admin Auth/JWKS/JOSE dependency files and no protected environment files. The deployed library code is bundled into Next server chunks. This removes reliance on native require(ESM) for this dependency chain.

Installed Firebase Admin, jwks-rsa and JOSE already match their latest published versions checked during investigation. Next 16.5.3 is available, but an unrelated minor upgrade is unnecessary for the validated targeted repair. No dependency versions, overrides or lockfile are changed. Runtime is still Node 24 as specified by .nvmrc and package.json engines.

## Runtime comparison

| Context | Evidence |
| --- | --- |
| Default terminal node | 26.13.1; does not match the project's declared major |
| Project declaration | Node >=24 <25 and .nvmrc=24 |
| Build/test executable | Node 24.24.0 used explicitly |
| Baseline strict production execution | 4 affected API GETs fail with 500 and ERR_REQUIRE_ESM |
| Repaired strict production execution | Same Node, native require(ESM) disabled; 16 checks pass |
| Actual Vercel build/function | Not independently accessible; verify dashboard and deployment logs after approval |

## Verification

- ESLint passed.
- TypeScript passed.
- 313 unit tests across 47 files passed in this group-01 workspace. This is a different suite from the independent repository's 319 tests.
- Local production build passed using isolated .next-verification output.
- Online production build passed using the existing .next-online-test output and server-secret stripping.
- Reusable npm run test:online-runtime passed 16 production-server checks with native require(ESM) disabled. It starts only an unused IPv4 loopback listener on port 3006 and stops its own child afterward.
- Recovery/register GET: 405 (unsupported method).
- Organisers GET without a session: 401.
- Voting GET: 200 public overview, without private ballot or counted-results data. This is intentional existing behaviour.
- All four protected POSTs: 401 for missing/malformed credentials and 403 for a disallowed origin.
- The guest overview performs read-only Firestore access, so Firestore module loading and existing backend connectivity were exercised. Malformed tokens exercise SDK initialisation/rejection without creating users or granting permissions.
- Production dependency audit: zero findings before and after the repair. package-lock.json is unchanged.
- Online artifact privacy scan: 1,333 checked files, zero findings.

The smoke test needs the existing protected .env.online-test.local, built online output, a free port 3006 and read-only Firestore connectivity. It does not create accounts, sign in as users, refresh user tokens, change claims, approve/remove organisers, recover accounts, upload files or submit ballots. Successful authenticated write workflows are deliberately not exercised. Existing unit regressions remain the logic evidence until separately approved live acceptance checks.

## Files changed

- next.config.ts: supported bundling configuration (two added lines).
- package.json: test:online-runtime command only; dependency/engine declarations unchanged.
- scripts/check-firebase-admin-runtime.mjs: reusable production execution and guard regression check.
- docs/cloud/FIREBASE-ADMIN-RUNTIME-REPAIR.md: this report.

No website TSX, styles, translations, photographs, route handlers, authentication/authorisation logic, security rules or storage policies are changed. No new environment variable or public diagnostics endpoint is added.

## Vercel settings and approval sequence

1. Confirm Node.js Version 24.x in Project Settings -> Build and Deployment. The source engine range already restricts the major to 24. Actual build/function patch versions must be checked in Vercel's logs/settings; they are not established by the current HTTP error trace.
2. Do not add experimental Node flags or rely on enabling require(ESM). The repair passes with it disabled. Review any project-defined NODE_OPTIONS separately; platform-managed flags need not be overridden.
3. Keep the existing online-test Production environment, Firebase/Supabase credentials and origin configuration. No credential rotation or policy change is required for this repair.
4. After explicit owner approval, commit only these reviewed changes on main and push exclusively to team, verified as IT-Project-Group1/group1_project. Never push to the company origin or use pushboth.
5. Verify the resulting Vercel Production deployment identifies that exact commit. Use a fresh build if old artifacts remain; no deployment has been triggered during preparation.
6. Recheck deployed cold GET responses and credential/origin rejection without valid mutation requests. Inspect runtime logs for the absence of the loader error. Only then consider separately approved authenticated acceptance checks.
7. Keep the account reset paused. It requires the owner's final confirmation after deployed APIs are verified. No invitations, owner-recovery UID or existing account has been changed here.

The missing deployed hostname in Firebase Auth authorised domains was identified in the earlier reset review. It is separate from this module-loader repair and remains a later approved activation/configuration task.

## References

- Next installed guide: node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/transpilePackages.md
- https://nextjs.org/docs/app/api-reference/config/next-config-js/transpilePackages
- https://github.com/auth0/node-jwks-rsa/issues/507
- https://github.com/firebase/firebase-admin-node/issues/3181
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions

## Production log review and non-blocking maintenance warning

On 23 December 2026 the owner reported reviewing the latest Vercel runtime logs. In the selected timeline the only message was from /api/online/voting:

> The credentials option is deprecated. Please use the auth object constructor instead.

Classification: non-blocking maintenance issue. The owner reported no ERR_REQUIRE_ESM or HTTP 500 errors in that selected timeline. This is owner-provided log evidence, not an independently authenticated log inspection or a claim that every historical request is error-free. Independent production verification already passed all 16 public-read/authentication/origin checks.

Action: retain the warning in the maintenance backlog and review the upstream constructor migration during a separately justified, compatible SDK update. Do not change dependencies, service-account credentials, authentication configuration, token verification or security checks solely to suppress this message. No specific emitting library/version is asserted without a full warning stack. The warning does not block the controlled account-reset plan.

## Account-reset readiness and lockout safeguards

Read-only recheck: group1-testing still has two enabled organisers, the initial bootstrap remains closed with both original invitations consumed, and Email/Password sign-in is enabled. The deployed hostname group1-project-pi.vercel.app is now present in Firebase Auth authorised domains; the earlier missing-domain item has been resolved outside this documentation update. Existing local invitation configuration parses as two distinct eligible email-bound entries, but these are the old invitations, not newly generated ones. No fresh invitations or replacement accounts have been created.

Technical deployment readiness is confirmed for the previously tested API boundaries. Destructive reset execution remains conditional on the owner's separate final confirmation and completion of the following preflight; this message is not authorisation to delete accounts or alter settings:

1. Recheck and privately snapshot the exact account-related reset scope. Stop if unexpected users or dependent records appear. Preserve the shared givingRounds/university workspace, unrelated projects/votes/funding, all stored objects and local emulator data. The preserved workspace's historical creator reference will not automatically transfer to the new UID.
2. During the approved cutover, generate two fresh independent 32-byte random invitation tokens, bound to [protected account identifier redacted] and [protected account identifier redacted]. Store tokens only in the protected .env.online-test.local and ignored .secrets/organiser-invitations.json. Never print tokens or include them in Git/reports. Validate two distinct normalised eligible emails and sufficiently long distinct tokens before use.
3. While bootstrap is still sealed, load the replacement ORGANISER_SETUP_INVITES_JSON and an empty obsolete OWNER_RECOVERY_UIDS value in Vercel Production, then redeploy. Vercel needs raw JSON, without dotenv's surrounding single quotes. Verify the intended new deployment is active before deleting/reopening setup. Do not assume changing local configuration updates Vercel or an existing deployment. No runtime configuration change has been made during this readiness check.
4. Check obsolete deployment URLs and other cloud-connected app instances before reopening bootstrap: they must not provide an accessible path that accepts the old invitation configuration. Earlier deployments retain earlier environment values. Use the current production website for registration; any necessary restriction/retirement of obsolete deployments or local cloud instances requires explicit approval. Do not alter emulator accounts/data or remove rollback source history.
5. Confirm that the cutover deployment has cleared the obsolete OWNER_RECOVERY_UIDS setting, then perform only the approved Auth/profile/setup/account-related cleanup. Old accounts must not remain active while their setup record is reopened. Confirm the new invitation-bearing deployment and zero-user/zero-profile reset state before the owner begins registration. Do not broaden roles, rules, domain eligibility or organiser limits to avoid a setup error.
6. The owner personally registers the first organiser through the deployed website, entering their own name, password and matching invitation. The assistant must not create that account or record the password. Keep the second invitation available until the second intended organiser completes registration; do not clear all invitations after the first success or prematurely close bootstrap.
7. Verify the first account's new Firebase UID privately against its email, organiser profile, trusted claims and claimsPending=false. Configure that UID in protected local and Vercel Production OWNER_RECOVERY_UIDS, then redeploy. Recovery is UID-bound, not email-bound; the old UID must not be reused or printed. Normal invitation registration does not require the recovery allowlist to be populated.
8. The second invitation completes controlled bootstrap. Later organiser registrations become applicants; existing organisers approve them, subject to the unchanged three-active-organiser cap. A failure during signup must trigger inspection of the same Auth UID/profile/setup state and a supported retry, not another blind reset, account recreation or direct role grant.
9. After confirmed account deletion, remove .secrets/organiser-logins.json and retire any obsolete local invitation copies as approved. Retain the fresh invitation records installed during preflight until both intended registrations are complete. Do not remove private cloud/emulator backups indiscriminately or change unrelated credentials. New account passwords are not stored by the assistant.

Current disposition: ready to schedule the controlled reset once its configuration preflight and final approval are complete. No reset, invitation rotation, credential cleanup, recovery reconfiguration, dependency change or additional deployment has occurred in this documentation step.
