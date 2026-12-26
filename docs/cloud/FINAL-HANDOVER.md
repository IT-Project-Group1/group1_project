# Final Handover — Elias and the University Project Team

Updated 26 December 2026. This is the primary operational guide for the existing application; it consolidates the earlier colleague/deployment notes. No passwords, keys, invitation values or private user identifiers belong here. New UI wording is a first pass for team review.

## Current application and evidence

- Live website: https://group1-project-pi.vercel.app/en
- Active source: `IT-Project-Group1/group1_project`, branch `main`.
- Owner workspace: `C:\Users\Lenovo\Documents\group-01`.
- Existing deployed/source baseline: `f5de9608f716c07478a13dbeea99b784ca3a8ecd`. Final wording/documentation changes are pending owner approval to commit and deploy.
- Local emulator website: http://localhost:3001/en. Separate cloud-connected local website: http://localhost:3002/en.
- Temporary online testing ends approximately 14–21 January 2027; use the approved shutdown process, not an automatic deletion date.
- The full verification record is [PRODUCTION-VERIFICATION-2026-12-26.md](PRODUCTION-VERIFICATION-2026-12-26.md). Core production acceptance passed; focused finalisation results are appended there. Do not repeat that suite just to set up a colleague's machine.

The original company repository and separate independent project are not deployment targets. Source publication, portrait consent, company branding and university/contributor rights remain separate matters in [PUBLIC-REPOSITORY-REVIEW.md](PUBLIC-REPOSITORY-REVIEW.md). This guide grants no release permission or platform access.

## Architecture and technology

| Layer | Implementation |
| --- | --- |
| Application | Node.js 24, Next.js 16 App Router, React 19, strict TypeScript; server route handlers run in Node, not Cloud Functions. |
| UI | Tailwind CSS 4, existing OpenCharities brand components/tokens; next-intl for English, Dutch and Austrian German. |
| Online identity/database | Firebase Authentication Email/Password and Firestore, project `group1-testing`; Firebase Admin verifies identity/revocation and server-owned profiles/custom claims. |
| Online files | Private Supabase buckets `project-images` and `supporting-documents`; Firebase third-party authentication, exact expiring upload grants, server-authorised reads/downloads. |
| Local development | Auth, Firestore and Storage emulators for `demo-oc-innsbruck`, private persistent exports. No cloud credentials needed. |
| Supporting libraries | sharp for server image checks, browser image compression, qrcode for share codes. Stripe is retained only for optional test-mode examples; no real payments. |
| Verification | ESLint, TypeScript, Vitest; isolated emulator acceptance. Temporary browser tooling is ignored, not an application dependency. |
| Hosting | Existing Vercel Next.js deployment; `vercel.json` enables Git deployments from main only. Hosting account eligibility/usage must be verified, as explained below. |

`app/` contains routes and API entry points; `features/` contains authentication, account lifecycle, proposals, schedules, voting and provider interfaces; `lib/backend/` holds privileged server operations; `lib/config/` owns environment handling; `lib/storage/` manages private files; `components/brand/` and `app/oc-tokens.css` supply the design; `messages/` holds translations. `docs/cloud/` contains configuration, policy, verification and shutdown references. Core university workflows use the independent Firebase/Supabase backend, not an OpenCharities sandbox API. Optional examples retain their own contracts and restrictions.

Important private collections include `givingAccounts`, `givingOrganiserRequests`, notifications, invitations, account control/jobs/resets/audit, proposals and private evidence, round schedules/voting rounds, ballots/results, duplicate-vote ledgers and upload grants. Public proposal/round mirrors contain approved information. Clients cannot promote themselves or directly write ballots, results or privileged control state. See [SETUP.md](SETUP.md), [ACCOUNT-LIFECYCLE.md](ACCOUNT-LIFECYCLE.md) and the existing rules/SQL for schema details.

## Elias: required software and repository setup

Install VS Code, Git, Node.js 24 with its bundled npm, and Java/OpenJDK 21. VS Code is the editor; Node and Java are separate runtimes. No paid editor, AI subscription, global Firebase CLI or production keys are required for local development.

Use your own GitHub account and MFA. The organisation owner must approve your repository access. Do not share the owner's login, personal access token or service-account key. Application organiser access is separate from GitHub/cloud access.

For a new colleague clone, name the approved repository remote `team` from the start:

```powershell
git clone --origin team https://github.com/IT-Project-Group1/group1_project.git
cd group1_project
code .
git branch --show-current
git remote -v
node --version
java -version
npm ci
```

Expected Node major is 24 and branch is main. On the owner's existing machine, `origin` remains the company repository, `team` remains the team repository and upstream remains `origin/main`. Do not replace that configuration or copy it to a colleague's machine. Never push to the company repository or use pushboth.

## Local development without production credentials

Only in a fresh clone, when `.env.local` does not already exist:

```powershell
Copy-Item .env.example .env.local
npm run emulators
```

In another VS Code terminal:

```powershell
npm run dev
```

Open http://localhost:3001/en. The launcher starts Auth/Firestore/Storage locally, imports an existing private `.firebase/local-data` export if present and exports on graceful shutdown. Stop with Ctrl+C and wait for export completion. Do not copy the owner's emulator data or use an existing workspace as a destructive test fixture.

For a fresh local installation only, `npm run owner:local-key` creates an ignored local recovery key and local hash; restart the dev server afterwards. Open `.secrets/local-owner-recovery.json` privately on that machine, then use the local Owner Recovery page to issue an email-bound owner invitation and register yourself. Never run this local bootstrap to configure the cloud, overwrite an existing key or reset someone else's installation. Existing two-invitation initial bootstrap remains supported but is not needed for this fresh local recovery route.

Read AGENTS.md, INTEGRATION.md and BRAND.md before changes. Work on main, use existing providers/brand components and keep all three translation catalogues in sync.

## Optional cloud-connected development

Source contributors normally use emulators. A trusted cloud maintainer receives separately approved credentials through a secure channel, or uses their own approved dedicated service account; never copy the owner's personal logins. Cloud mode can mutate the shared testing database, so use only approved isolated synthetic records.

For a fresh protected file, copy `.env.online-test.example` to `.env.online-test.local`; never overwrite `.env.local` or an existing protected online file. Enter actual values privately, then run:

```powershell
node scripts/check-online-test.mjs
npm run dev:online-test
```

The read-only configuration/connectivity checker must pass. Open http://localhost:3002/en. Online launchers clear emulator overrides and use a separate `.next-online-test` output. Do not run dev and production build/start against the same output simultaneously. Use `npm run build:online-test` and `npm run start:online-test` when a separate online production-runtime check is actually required.

Configuration names, never values:

- Public Firebase web configuration: `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`.
- Public environment/URLs: `NEXT_PUBLIC_APP_ENV`, `NEXT_PUBLIC_FIREBASE_EMULATORS`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Server-only: `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `SUPABASE_SECRET_KEY`, `APP_ALLOWED_ORIGINS`, `OWNER_RECOVERY_UIDS` and the existing initial-bootstrap setting `ORGANISER_SETUP_INVITES_JSON`.

Keep the cloud projects, existing credentials and initial-bootstrap configuration unchanged. Reusable invitations are stored as private token digests in Firestore; they do not require new Vercel environment values. The cloud owner recovery key is also stored only as a digest in Firestore, not as a new dotenv/Vercel secret. Public Firebase identifiers are not administrative credentials; server keys must never have a `NEXT_PUBLIC_` prefix.

Online storage accepts original pictures and supporting files up to 10 MiB under the existing checks. Pictures are compressed in the browser toward a few hundred KB where practical; online project image output is capped separately. PDFs remain up to 10 MiB. Direct browser uploads avoid Vercel's default 4.5 MB function payload ceiling. Private supporting documents require organiser authorisation and use approximately 60-second signed downloads. Buckets must remain private.

## Elias: Firebase, Google Cloud, Supabase and host access

No permissions were changed during finalisation. The owner must approve any dashboard access separately and invite your own accounts.

| Service | Access procedure and boundary |
| --- | --- |
| GitHub | Owner checks membership/repository permissions for `IT-Project-Group1/group1_project`. Existing agreed repository access is separate from ownership. |
| Firebase/Google Cloud | Owner selects project `group1-testing` in Firebase Users and permissions / Google Cloud IAM, then grants only the role required for the approved task. Begin with read-only inspection where sufficient. Firebase project membership is not permission to change billing, service accounts or policies. Avoid blanket Owner/Editor access for routine testing. |
| Supabase | Owner reviews organisation/project access and the roles actually available on the Free plan before inviting your account. Do not assume project-scoped/read-only roles are available free. Do not upgrade just to add access. If the available scope is too broad, the owner performs the required dashboard action. |
| Vercel | GitHub repository access does not confer Vercel dashboard access. Keep the owner account and secrets private. Hobby has collaboration restrictions; do not invite paid seats or start a Pro trial. The owner can inspect logs and share sanitised diagnostics when free dashboard collaboration is unavailable. |

Firebase Authentication Admin plus Cloud Datastore User are the existing backend service account's operational permissions; they are not a recommendation to distribute its private key to every contributor. Supabase service secrets bypass client policies and must remain protected. Console access, new credentials and permission changes require owner approval.

## Independent organiser registration and daily account use

Students register at `/en/sign-up?role=student` using the required student-domain address, first/last name and password. Test identities are not verified university enrolments or mailboxes.

Elias's existing organiser access was checked read-only on 26 December: Auth enabled, organiser profile enabled, no deletion/claims pending, `role=authenticated` and `app_role=organiser`. Password was not changed. The previous testing incident revoked sessions, so sign in again if required; do not reset the password merely to refresh a session.

For a new organiser:

1. An authorised organiser opens profile menu → User Management → Create organiser invitation.
2. Enter the organiser's own password and the recipient's exact eligible email, then create the invitation.
3. Deliver the displayed one-use invitation privately. Do not put it in Git, an issue, a screenshot or presentation.
4. The recipient opens `/en/sign-up?role=organiser`, enters their own name, email and password, and supplies that invitation. They register independently; nobody creates their password for them.
5. The invitation expires after 24 hours, is bound to the exact email and is consumed atomically. It cannot exceed three active organisers. Without an invitation, normal post-setup registration creates a pending application requiring approval; the domain alone never grants privileges.

My Profile → Edit Your Profile contains name editing, password change and self-deletion. Password change requires reauthentication and revokes sessions. Self-deletion uses a Cancel / Delete Account dialog for students, organisers and protected owners alike. There is no affected-record preview, typed phrase or recovery-key field. A recent session proceeds directly; an older session asks for the current password. Successful deletion signs out and redirects to the locale homepage. Deletions are resumable and revoke outstanding Supabase upload grants. Historical proposals, files, ballots and published results remain, with personal references anonymised. Ordinary organisers cannot remove the protected owner or grant recovery privileges. User Management shows student counts, not a student presence/name directory.

Deletion, demotion or suspension may free an organiser position; approval/reactivation/invitation redemption must still pass server-side capacity checks. Do not demote or suspend existing organisers as a test.

## Owner: generate and save the recovery key securely

Read-only finalisation found **no recovery digest configured** and no reset in progress. This is a prerequisite blocker for an actual all-account reset, not a reason to reset accounts now.

1. On the trusted live HTTPS site, sign in personally as the protected owner. No one needs your password or token.
2. Open profile menu → User Management → Manage organiser accounts. Enter your current password.
3. Expand Owner Recovery. Click **Generate / Rotate Recovery Key** once. If a key already exists later, this invalidates the old key; do not rotate casually.
4. Immediately save the once-displayed value in your private password manager or encrypted offline storage, outside Git, screenshots, shared drives and the website. Never send it to Codex, Elias or a chat. It authorises account resets and protected-owner bootstrap without an existing login.
5. Hide the displayed value. Open `/en/owner-recovery` in a private browser, enter the saved key yourself and use **Check for Interrupted Reset** only. A successful status response confirms possession; do not click reset or create an invitation as a verification test.
6. Confirm privately that the key is saved and the status check succeeds. Report only success/failure, never the value. No Vercel environment update or redeploy is needed for this key.

If owner controls are absent, stop and inspect the protected owner UID configuration with the owner; do not change another organiser's role or broaden security rules. The old owner UID settings remain until a replacement owner is verified.

## Offline administrative recovery after the last organiser leaves

Normal self-deletion never needs an offline recovery key. If a previously saved administrative recovery key exists, its separate Owner Recovery mechanism remains available. If no key was saved and all organisers are deleted, an authorised Firebase administrator can issue a protected-owner invitation outside the website using existing approved service-account credentials. An empty organiser list never grants public registration privileges.

From a trusted Node 24 terminal in the project root, with the existing protected `.env.online-test.local` configuration and no emulator overrides, the administrator may run the following only after approving that specific recovery operation:

```powershell
$organiserEmail = Read-Host "Approved organiser email"
node scripts/restore-owner-invitation.mjs --email $organiserEmail --confirm-owner-recovery
```

This command is not part of the deployed UI and does not create an account. It is restricted to group1-testing administrative credentials, refuses an active reset/full organiser capacity, seals legacy bootstrap and issues a single-use, email-bound invitation expiring after 24 hours. The private value is written only to an ignored `.secrets/owner-invitation-<random>.json` file, never printed. Open it privately, deliver it securely to its recipient, register independently through the normal organiser form, then remove the private invitation file after successful use. No real cloud recovery command was executed during testing; its transaction and last-organiser recovery were verified with isolated emulators. Never share administrative credentials or run the command just to test production.

## Planned final account reset — not executed, separate approval required

Before approval: verify saved recovery-key possession, agree on the exact account list and retention consequences, take an approved private backup, and close testing access while the maintenance reset runs. All-account reset removes both existing organisers and all other selected Auth/profile/application/notification personal records. It preserves project, proposal, voting, funding and stored-file history, anonymises personal references and retains private duplicate-vote protection. It is not a storage/project reset or a password-restorable backup.

After explicit final reset approval only:

1. Open Owner Recovery, enter the saved key privately and choose Preview Affected Records. Review every account and the displayed consequences. Stop if scope differs from approval; do not select a project/round delete action.
2. Type `RESET DEMO ACCOUNTS` and confirm the final dialog. Resume the recorded reset until complete. If interrupted, use Check for Interrupted Reset with the same key and continue the existing job, rather than starting an unrelated reset.
3. From Owner Recovery → Restore Owner Access, issue a fresh email-bound owner invitation for the owner's intended organiser email. This special owner-bootstrap invitation, unlike an ordinary organiser invitation, restores protected ownership.
4. The owner personally registers through the normal organiser signup form using that private invitation and a password they choose. Verify login, User Management ownership and recovery access. Never grant a role merely because the database is empty.
5. The new owner issues an ordinary invitation to Elias's intended email. Elias registers independently. Verify the three-active-organiser cap and application approval path using agreed identities.
6. Only after the new owner is verified, review obsolete protected UID allowlists, consumed initial setup invitations and private local credential records. If `OWNER_RECOVERY_UIDS` or legacy bootstrap values require a change, obtain configuration/deployment approval and update the host/local protected settings privately. Do not erase current recovery access prematurely.
7. Verify retained project/ballot/result/file counts and notifications, then reopen testing. Do not publish a real account list or reset evidence containing personal data.

This reusable recovery path was exercised in isolated emulators. No real cloud full reset has been performed. The saved key remains usable independently of deleted website accounts; possession must be protected accordingly.

## Voting rules and existing limitations

Organisers create a round, choose university/public audience and voting method, then prepare proposals. Student submissions are optional only for university rounds. Public rounds use organiser-provided proposals. Close submissions before opening voting. Close voting, count and review privately, then publish with the separate action.

Single choice gives one point to one project; approval gives one point per selected project; ranking requires every project once and awards N through 1 points. Funding is proportional to points, rounded to cents, capped at each project's request. Excess remains unallocated; it is not redistributed automatically. Results are published deliberately; no automatic result emails are implemented. Funding is simulated.

Submitted proposal content and final ballots are immutable. Review decisions can change until proposal publication. Published projects lock review status. University voting is one final ballot per eligible account/email identity, with private duplicate protection surviving deletion and same-email re-registration. Public voting is cookie/browser based: clearing cookies, private browsing or changing device can allow another ballot. It does not prove one person/one vote. Student addresses are not mailbox/enrolment verified. These are existing limitations, not new production defects.

QR codes encode the live HTTPS voting URL. Automated QR rendering/link checks and browser voting passed; physical iOS/Android camera scanning and real mobile Safari still need a device check. Never share a localhost QR link with remote testers.

## Making changes, checking and deploying

Coordinate edits on main; keep the tree clean before pulling and stop on divergence rather than force-pushing:

```powershell
git remote get-url team
git status --short
git pull --ff-only team main
```

For meaningful source changes, use the existing validation appropriate to risk:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Avoid building into a running dev output. For unchanged production functionality, reuse documented acceptance evidence. The final copy-only patch used translation catalogue and sanitised-diagnostic/HTTP tests rather than repeating complete builds/suites. Use `npm run test:account-lifecycle` only when lifecycle behaviour changes: it uses separate fresh memory-only emulator ports and must never target existing local/cloud data.

Before an approved upload, review explicit changed paths and `git diff --cached` privately. Exclude populated `.env*`, service keys, `.secrets`, emulator exports, backups, logs, screenshots and generated outputs. Only the two placeholder env examples may be tracked. Do not stage a conversation transcript.

After the owner's explicit commit/deployment approval, commit only the reviewed paths, then:

```powershell
git push team main
```

Never push to origin or use pushboth. The current native integration is intended to build accepted main pushes automatically; `vercel.json` enables main and disables other branch deployments. That file does not grant account eligibility, block every manual CLI deployment or make paid plans free. GitHub CI and Vercel native builds are separate; a successful push is not a successful deployment.

In Vercel, verify project `group1-project`, connected team repository, production branch main, Node 24, `npm ci`, `npm run build`, framework output detection and the exact Production commit SHA. Review build completion, runtime logs and focused live smoke checks. Keep Production secrets protected and do not provide them to untrusted preview/fork builds. Firebase authorised domains and `APP_ALLOWED_ORIGINS` must contain the intended live hostname, while local port-3002 settings remain separate. Existing Netlify configuration remains fallback only.

## Free hosting and quota concerns

Published limits and their sources are in the verification report. Actual dashboard usage/subscription state remains unverified without owner access. Check Firebase Usage, Supabase Usage/project availability and Vercel Plan/Usage before the university presentation; do not enable billing to avoid a quota outage. Free services can pause at limits, and Supabase Free can pause after a week of inactivity.

Vercel's [Git guide](https://vercel.com/docs/git) explicitly disallows private organisation repositories on Hobby. Its [limits page](https://vercel.com/docs/limits#connecting-a-project-to-a-git-repository) states an organisation-repository restriction more generally, while the [collaboration guide](https://vercel.com/docs/deployments/troubleshoot-project-collaboration) says public-repository collaboration is free. Do not promise that this existing organisation repository and every colleague-authored commit will deploy free merely because the current website works. The owner must confirm the actual plan, connected repository/visibility and contributor eligibility; no Pro trial, paid seats or publication-rights bypass is authorised. Verify a colleague-authored deployment only after deployment approval. Do not change visibility or create a mirror to work around unresolved permissions.

## Diagnosing production errors

1. Record time, route, HTTP status, action and expected result, with synthetic fixtures only. Do not record bodies, personal emails, passwords, bearer tokens, private URLs or invitation/recovery values.
2. Distinguish the existing local emulator site, local cloud-connected site and actual Vercel site. A connection error on production does not mean the user's computer needs Firebase emulators.
3. In the Vercel project, select the exact production deployment/commit and time range. Inspect Runtime Logs filtered by the failing API route. The owner supplies sanitised exception type, safe code and operation if you lack access; GitHub access alone is insufficient.
4. Registration already logs an operation name, allowlisted exception type and safe error code, with generic public responses. Targeted diagnostic tests reject arbitrary names/codes and private fields. Other essential routes use generic public errors and do not currently provide the same per-operation production trace. If a new failure cannot be diagnosed, propose a narrow sanitised diagnostic with owner approval; never dump raw SDK errors, stacks, headers or request bodies.
5. Retain the proven Firebase Admin ESM transpilation and external `long` configuration in `next.config.ts`. The latter fixes Firestore REST integer serialisation under production minification. Do not downgrade dependencies or bypass authentication/rate limiting to hide failures.
6. Google auth `credentials`/`fromJSON`, Vite's future config-loader notice and firebase-tools' future Java requirement are maintenance warnings, not evidence that registration is broken. No dependency upgrade is required solely to silence them.

Authenticated Vercel runtime logs were not available during this finalisation. The latest owner-provided selected timeline had deprecation warnings only; that is historical evidence, not clearance of a new log window. Do not paste credentials to obtain access. No Vercel permissions/integration were changed.

## Backup, retention and shutdown

Follow [BACKUP-AND-SHUTDOWN.md](BACKUP-AND-SHUTDOWN.md) for the full approved procedure. A Git source backup is not a database/file backup. With explicit private-backup approval, `node scripts/cloud-backup.mjs --confirm-private-backup` writes an ignored bounded export of Firestore, Auth metadata and referenced Supabase objects. Verify `MANIFEST.json` is complete and store the result encrypted. Auth metadata does not contain passwords/hashes and is not a password-restorable backup. Never commit or share it as source.

Before the January end date, agree the shutdown date, preserve authorised assessment evidence/backups, close voting/submissions, disable public access and automatic deployments, then separately approve credential revocation and any data/project deletion. Include historical deployment URLs when checking shutdown. Preserve runnable source and local emulators. Do not delete cloud projects or account data just because the test period is over.

## Finalisation approval gate

The proposed patch changes seven message values per language and consolidates documentation. It adds no features, organiser editing, paid services or dependency changes. Browser tooling/results remain private and ignored. Owner recovery-key generation, an actual account reset, permission changes and source commit/push/deployment remain separate approval actions. The existing accounts, project history, portraits, branding and policies must be preserved.
