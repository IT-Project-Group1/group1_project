# Deployment And Colleague Handover

Updated 22 December 2026. Temporary university testing ends approximately **14–21 January 2027**. This document contains no passwords, tokens or private configuration values.

## Current state

- The cloud-connected app runs locally at **http://localhost:3002/en**, bound to this computer. It is not a public website.
- Firebase **group1-testing**, Spark: Email/Password, trusted backend claims, approved cloud Firestore rules and two READY indexes. The original **demo-oc-innsbruck** emulators and their data remain independent.
- Supabase **IT-Project / group1-testing**, Free: both buckets remain private,10MiB limits, exactly the reviewed INSERT-only storage policy. The owner confirmed both SQL files succeeded, no conflicting policies and zero leftover SQL test grants.
- Actual account, approval, notification, proposal, voting and file workflows passed the live API/browser checks in IMPLEMENTATION-REPORT.md. The60-second document link was tested through actual expiry. Source validation last passed lint/typecheck,313 tests in47 files and production builds; no application code changed in the final acceptance/cleanup work.
- Scoped cleanup removed5 synthetic rounds,8 proposals and their ballots/results,4 uploaded files and4 temporary accounts. The **two intended organisers** remain, with sealed bootstrap. There are no remaining rounds, proposals or upload grants in the checked test environment.
- Private retained organiser login details are in `.secrets/organiser-logins.json` on the owner's machine. Open privately in VS Code; never commit/share that file or include it in a source archive. The organisers can edit their own display names under My Profile. Subsequent organisers apply for approval; setup invitations must not be used to reopen bootstrap.
- The cloud implementation is committed and uploaded privately as **8a40fc65ea6312b8cff939b63064851ed072e60b**. The later automatic-deployment config/docs are local uncommitted preparation only. A colleague can clone the cloud implementation now; the new hosting policy needs separate commit/upload and activation approval.

## Owner actions before external testing

1. Owner recovery is configured for the account explicitly selected by the owner. Its actual Firebase UID was verified and stored only in protected OWNER_RECOVERY_UIDS; the port3002 app was restarted to load it. Both Auth records and organiser profiles were compared before/after and are unchanged. No activate/remove recovery action was executed. Preserve this private setting; do not copy it into source/browser fields.
2. Keep MFA/recovery control over GitHub organisation/repository, Firebase/Google Cloud, Supabase and the hosting account. Give colleagues their own logins and minimum required access; do not share the owner's accounts.
3. Keep the team repository private until PUBLIC-REPOSITORY-REVIEW.md is resolved: company/course redistribution permission, team portrait/name and Git-identity consent, stock asset/metadata review and remote-only GitHub material. Do not invent an open-source licence. Public hosting of company branding/material also needs permission.
4. Review the current source, exact upload destination and staged diff. Publish only authorised source/configuration templates/docs after explicit commit/push approval. Exclude `.env*` values, `.secrets`, `.firebase`, local data, generated artifacts, private backups, source ZIPs and conversations.

## Hand source to colleagues after upload approval

In this owner's workspace, **origin** stays the company repository and **team** stays the private organisation repository. Work on main only; do not create branches or force-push. Stage reviewed source paths through VS Code Source Control and inspect `git diff --cached` privately before the authorised commit. With separate upload approval, `git push team main` updates only the team repository. Updating origin or running pushboth requires approval for both destinations; no automatic synchronisation is intended.

After the reviewed version is available, grant friends the needed private repository access and have them use their own accounts:

```powershell
git clone https://github.com/IT-Project-Group1/group1_project.git
cd group1_project
code .
```

In a colleague's fresh clone, origin naturally points to the team repository. Do not copy that remote setup over the owner's company/team arrangement. Coordinate overlapping main edits, use `git pull --ff-only origin main` from a clean tree and stop to review divergence rather than force-pushing. Friends can use their own AI tools; no chat history is included or required.

Read AGENTS.md, INTEGRATION.md, BRAND.md, CONTRIBUTING.md and this cloud guide before making changes. Preserve Node24, Next16, React19, strict TypeScript and existing providers/brand components. Keep translation keys in all supported locales. No paid services or framework major changes are required.

## Run locally with independent emulators

Install **VS Code, Git, Node.js24 and Java21**. VS Code is the editor; Node/Java remain separate runtimes. From VS Code's terminal:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run emulators
```

Use the copy command only for a fresh clone; never overwrite existing local configuration. In a second terminal:

```powershell
npm run dev
```

Open http://localhost:3001/en. A fresh emulator installation has its own accounts/data; it does not contain the owner's cloud identities. Student signup works normally. To test organiser setup, configure two unique email-bound invitations for that local installation in its ignored `.env.local`, following ORGANISERS.md's JSON format and the owner's controlled setup procedure. Do not reuse the consumed online bootstrap or copy a private emulator export through Git. Preserve existing exports before any separately approved destructive local reset.

## Run cloud-connected locally

Only a trusted cloud maintainer should receive separately approved protected credentials through the owner's secure channel. Source-only contributors can work with emulators and do not need backend keys. Copy `.env.online-test.example` to `.env.online-test.local` only when that file does not exist, then privately enter the intended project values; never replace `.env.local`.

```powershell
node scripts/check-online-test.mjs
npm run dev:online-test
```

Open http://localhost:3002/en. The first command is read-only and reports status without secrets. Do not rerun organiser-invitation generation for this already sealed cloud setup. The owner retains existing account login details privately; colleagues should register their own student or organiser-applicant accounts through the app and request approval as needed. At most three active organisers are permitted.

For source changes, run the established checks when justified:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Use the online launcher's build/start commands only for the online configuration and separate output. Do not run a production build into the same output directory while its development server is running. Detailed verification scripts/results under `.firebase/verification` are private one-off records, not a production seed/reset mechanism; their synthetic fixtures have been removed.

## Chosen public hosting — Vercel Hobby automatic main deployments

Follow [VERCEL-AUTOMATIC-DEPLOYMENTS.md](VERCEL-AUTOMATIC-DEPLOYMENTS.md) for the current supported workflow, written publication permissions, exact Production variables and step-by-step dashboard setup. It supersedes the earlier manual-per-deployment option. Main is explicitly enabled and all other valid branches are disabled in the prepared local vercel.json.

Colleagues use their own GitHub identities and the intended repository Admin access; public-repository collaboration does not require paid Vercel seats. The owner retains organisation ownership and the Hobby dashboard. The repository must first be cleared and explicitly approved for public release: the current private organisation repository cannot use Hobby native Git integration. Initial import/deployment and the enabling commit/upload remain separately unapproved. No visibility, cloud policy, credential, billing or public deployment change was made.

After activation approval, trusted main pushes intentionally deploy automatically. Contributors must run the project checks before pushing; Vercel's native build does not automatically await GitHub CI. Verify one actual colleague-authored main commit and the focused host/runtime smoke test after approval. Keep the Netlify manual fallback, existing private backend projects and January shutdown instructions.

## Preserve and shut down in January

Follow BACKUP-AND-SHUTDOWN.md around the agreed14–21 January2027 end date. Preserve the final authorised source commit/lockfile and separately approved private data/file backups. A Git source copy does not back up accounts or databases; Auth metadata is not a password-restorable backup. No backup/migration was executed by this handover.

Close participation, take authorised verified backups, pause/unpublish all testing deployments, disconnect deployment access and revoke temporary server/host credentials after approval. Keep the company project and original local emulator export untouched. Resource deletion and private-data retention decisions need explicit owner approval after backup verification. Do not schedule paid backups, TTL, automatic recharge or paid infrastructure.
