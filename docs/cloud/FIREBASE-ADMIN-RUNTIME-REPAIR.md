# Firebase Admin production-runtime repair

Prepared 23 December 2026 in group-01. Local changes only: no commit, push or deployment; no cloud account/reset, policy, storage, ballot or proposal mutations.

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
