# Free Deployment For The January Demonstration

> Current operations (26 December 2026): use [FINAL-HANDOVER.md](FINAL-HANDOVER.md) for the existing deployed application, Elias/team workflow, owner recovery and final approval gates. The setup/import actions below are retained technical references, not instructions to recreate projects, reopen bootstrap, republish policies or change visibility. Actual Vercel plan/usage and organisation-repository eligibility still require dashboard confirmation; no paid upgrade is authorised.


**Current chosen workflow:** native Vercel Hobby GitHub integration with automatic deployments from **main only**, conditional on authorised public team-repository release. See [VERCEL-AUTOMATIC-DEPLOYMENTS.md](VERCEL-AUTOMATIC-DEPLOYMENTS.md) for verified colleague/public-repository support, exact permissions and dashboard sequence. The change is prepared locally, not committed/uploaded/activated. This supersedes the earlier manual-per-deployment Vercel guidance; Netlify remains a manual fallback.

Current operational handover: [FINAL-HANDOVER.md](FINAL-HANDOVER.md). Approved test-project cloud policies and localhost API/browser acceptance, including actual signed-link expiry, are complete. Scoped cleanup preserved the two intended organisers and removed the temporary fixtures. Actual public-host packaging/runtime and external-device acceptance remain pending separate approval.

## Proposed Primary Host — Vercel Hobby

Updated 22 December 2026. **Vercel is prepared, not deployed or live-verified.** Netlify configuration and its manual workflows remain below as an optional fallback. A public team repository is conditional on company release permission and the findings in [PUBLIC-REPOSITORY-REVIEW.md](PUBLIC-REPOSITORY-REVIEW.md); no visibility change is authorised yet.

Use the owner's Hobby account for this temporary non-commercial university prototype, ending approximately 14–21 January 2027. Do not select Pro, a trial, paid seats/add-ons or a paid domain. Vercel describes Hobby as personal/non-commercial; if the project becomes an operational company service or its eligibility is unclear, obtain clarification rather than assuming a free plan covers it. [Plan eligibility](https://vercel.com/pricing).

### Configuration and compatibility

- `vercel.json` selects native Next.js, `npm ci`, `npm run build`, Frankfurt (`fra1`) and **automatic Git deployment from main only** (`main: true`, `**: false`). The true match enables main; the catch-all disables other valid branches including slash-separated names. It contains no credentials. Keep Next's output-directory detection; do not set a static export, SPA rewrites, legacy `builds` array or Netlify output directory in Vercel.
- The existing Node engine restricts builds/runtime to major24; select 24.x explicitly in the dashboard too. Local/default builds remain separate from `.next-online-test`. Vercel build/backend guards refuse local emulator mode. All online public settings must be entered before building. [Supported Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).
- Next16 App Router SSR, route handlers and `proxy.ts` fit native Next hosting. Proxy performs locale routing/developer-route blocking; privileged Firebase Admin code stays in Node route handlers. No Edge Firebase Admin port or paid Firebase Functions service is needed. Admin clients initialise lazily, use certificate credentials, verify revoked/disabled users and use Firestore REST online. No long-running daemon, WebSocket server or persistent local filesystem is required. [Next.js support](https://vercel.com/docs/frameworks/full-stack/nextjs).
- Original images/documents upload **browser → Supabase**, after the backend grants the exact object path. The backend receives small JSON, then validates the stored bytes using native sharp. Private evidence downloads return a 60-second Supabase signed URL; document bytes bypass Vercel. Published/private project image responses are capped at2MiB. This fits Hobby's default4.5MB request/response ceiling; a10MB PDF must never be proxied through a Vercel request body. Metadata/list/result JSON must also remain bounded as rounds grow. [Function payload limits](https://vercel.com/docs/functions/limitations).
- Persistent permissions, ballots, approval capacity and rate counters remain in Firestore; Supabase grants/files remain private. Runtime credentials belong in the host's protected environment settings, never browser fields or Git. Vercel environment values can also be available during builds: there is no assumption of Netlify-style runtime-only scoping here. Trusted build source is essential. [Environment settings](https://vercel.com/docs/environment-variables).
- Next tracing excludes local dotenv, emulator/secret directories and evidence screenshots; `.vercelignore` adds CLI upload exclusions. These are defence in depth, not a way to hide files already committed to Git. Build only an approved clean checkout. Existing original team portraits are still public assets and require consent before either public code or website release.

Compatibility here means source/runtime review plus the recorded Next builds, not a successful Vercel adapter deployment. A linked Vercel build, function tracing/size, native sharp execution, exact host origins, cross-service permissions and real external-device testing remain pending separate approval. No Vercel project/token was created or CLI linking/pull/build/deploy run.

### Free limits and collaboration

The checked Hobby allowances include100GB fast transfer,10GB origin transfer,1million CDN requests and function invocations,4CPU-hours and360GB-hours provisioned memory; projects share the account allowance. Hobby function duration is up to300seconds with Fluid compute; use short request-bound operations and do not treat that as a background-job service. Daily deployment cap is100. Hobby has no paid overage purchase; exhausted services can pause. Watch Usage and stop testing at limits. [Hobby allowances](https://vercel.com/docs/plans/hobby).

Hobby cannot connect an organisation-owned **private** Git repository. The proposed public team repository removes that restriction only after release permission and an explicit visibility decision. Public-repository contribution is supported, but Hobby does not provide paid team collaboration features. Friends use their own GitHub accounts; the owner retains the Vercel account, settings and recovery. No shared login or paid member seats are needed. [Git restrictions](https://vercel.com/docs/git), [public contribution workflow](https://vercel.com/docs/deployments/troubleshoot-project-collaboration).

The chosen workflow now uses native GitHub automatic deployment from main only after release/activation approval. See VERCEL-AUTOMATIC-DEPLOYMENTS.md for the exact rules and owner/colleague dashboard sequence. No automatic deployment has been activated yet. Public-repository contributions are documented as free; the private organisation repository remains blocked on Hobby. Keep Production secrets limited to the intended project, with no Preview credentials or approval of unreviewed fork builds.

### Dashboard steps and acceptance

Follow the exact sequence in [MANUAL-STEPS.md](MANUAL-STEPS.md), Vercel section. Configure only Production with server credentials; leave Preview/Development unconfigured unless separately approved. Use a fixed free project hostname and exact APP_ALLOWED_ORIGINS/NEXT_PUBLIC_APP_URL, then add it to Firebase authorised domains. Preview URLs are not automatically permitted.

After an approved deployment, complete the live smoke-test matrix later in this document, including the two invitation-bound organisers, third approval/notifications,10MB direct file boundaries, private denial cases, all voting modes/count/publication and external QR links. Check function logs without printing tokens. Rollback uses an approved previous Vercel deployment; it does not restore Auth, Firestore or Supabase records.

At shutdown, follow BACKUP-AND-SHUTDOWN.md: close participation, take authorised private backups, pause/unpublish the Vercel project, disconnect deployment access and revoke temporary credentials. Preserve local emulator data. Delete resources only after separate approval and verified backups.

## Fallback Host — Netlify

Prepared 22 December 2026. **No public hosting deployment has been performed.** The test backend is now configured and locally cloud-tested; the selected host still needs its approved build/runtime and focused smoke test before external use.

### Retained Netlify Option

Use a manually deployed **Netlify Free** site on its free netlify.app subdomain. This Next.js application needs dynamic route handlers, Firebase Admin, private downloads and SSR; a static source ZIP/drag-and-drop export or GitHub Pages cannot run those operations. Keep Node.js 24 for build and functions.

The installed Next.js version is 16.4.5. Netlify documents App Router, SSR and API/route-handler support via its automatically selected OpenNext adapter, supporting Next.js 13.5 onwards. Node 24 is supported for builds and functions; set `AWS_LAMBDA_JS_RUNTIME=nodejs24.x` in the dashboard and verify the actual deployed runtime. A local Next build alone does not establish host compatibility.

**Actual build-only result:** Netlify CLI 27.33.0 / Next.js Runtime 5.16.13 successfully compiled this online-configured application and packaged the Node server handler on Windows, but failed packaging the Node middleware edge handler because of a Windows file-URL/module-path resolution error. No site or deployment was created. WSL is not installed here. Prefer the prepared **Linux GitHub Actions** build/deploy path for the approved demonstration, or an authorised Linux development environment. The Linux adapter build and live function runtime remain unverified; do not describe the Windows artifact as deployment-ready. Do not deploy Windows native sharp binaries to a Linux function without a verified cross-platform build.

Netlify Free currently has a hard **300-credit monthly limit**. It does **not** include native Git integration for organisation-owned private GitHub repositories or Developer team seats. Do not select a paid upgrade. Manual CLI deployment does not require that Git integration. Friends can use the prepared manually triggered workflow with a temporary deployment token, subject to the trust limitations in CONTRIBUTING.md. Check GitHub Actions' included private-repository allowance and keep paid usage disabled too.

Use only manual deployments during this short project. Minimise rebuilds and check Netlify usage before demos. Free quotas can pause/unavailable the site; zero cost does not guarantee uninterrupted service under abuse or exhausted limits. No automatic top-ups, payment card, paid domain, paid functions or image transformations are required by the proposed architecture.

## Owner Setup After Separate Approval

1. Finish Firebase/Supabase setup and live permission tests in SETUP.md. Keep all existing company resources/remotes unchanged.
2. Create one free manual Netlify project under owner control, without connecting the private organisation repository. Use its free subdomain. Do not upload a source ZIP containing secrets, `.firebase` or private data.
3. Configure public project visibility for external testers when approved. A project may start private; Free private visibility can prevent friends/external testers from accessing it.
4. Enter public NEXT_PUBLIC variables in build and function scopes as required; set the actual HTTPS base URL. Put FIREBASE_ADMIN_*, SUPABASE_SECRET_KEY, APP_ALLOWED_ORIGINS, ORGANISER_SETUP_INVITES_JSON and OWNER_RECOVERY_UIDS in **function/runtime scope only**. Never put secrets in netlify.toml, build command arguments or NEXT_PUBLIC variables.
5. Set Node build version 24 and dashboard function runtime `nodejs24.x`. Configure origins to exact intended HTTPS hostnames, with no wildcard. Add intended hostname to Firebase Auth authorised domains. Preview domains need explicit approval/configuration if used for browser tests.
6. Configure protected deployment credentials separately only after approval. Keep the owner Netlify account/MFA independent of friends' GitHub accounts.

## Manual CLI Path

The prepared config is `netlify.toml`; normal local development does not load it. The launcher loads `.env.online-test.local` explicitly without changing `.env.local` or printing values. For an approved build-only rehearsal, the optional Netlify CLI is pinned to 27.33.0:

```powershell
npm run build:netlify-online-test
```

The command runs the equivalent pinned CLI build with the intended online environment. Do not change `.env.local` to make this work. The CLI's offline build avoids importing hosted runtime secrets. The automatically selected Next adapter may require network access to install build tooling; no site is created by a build alone. Configure only public values when rehearsing without approved server credentials; never archive build environments or include secret files in artifacts.

After explicit deployment approval and with NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN configured securely for the existing site:

```powershell
node scripts/check-deployment-artifacts.mjs
npx --yes netlify-cli@27.33.0 deploy --no-build --prod
```

Stop if the privacy check fails. The Windows rehearsal revealed that the adapter copies the existing `.env.local` into its generated server function directory. Nothing was deployed, and the generated `.netlify` artifacts from that rehearsal were removed. The original `.env.local` remains untouched. Build from the clean Linux CI checkout, where protected local environment files are absent; never upload environment files as artifacts. The prepared workflow enforces the artifact check before deployment. An offline build does not by itself guarantee that the adapter excludes local secret files.

Do not pass a static public/ directory or deploy only `.next/static`; dynamic functions must be included by the adapter. Never upload `.env.online-test.local` itself. Inspect generated artifacts for accidental secrets before the first approved deployment.

## Optional Manual GitHub Actions Path

### Build-only verification first

The separate `.github/workflows/verify-online-test.yml` contains **no deployment step**, cloud credentials or repository secrets. It uses a fresh Linux checkout, Node24, the reviewed lockfile and fictional public settings. Once the owner separately approves uploading/running that workflow on team/main, use Actions > Verify Online Testing Build (No Deployment) > Run workflow > main. No Netlify site, token or paid account is required for this build-only check. Its success verifies compilation, Linux Node/edge packaging and artifact privacy; it does not prove live Firebase/Supabase permissions or resolve residual dependency advisories. This workflow has been prepared, not run remotely.

No usable local Linux engine was found: Docker is absent and WSL is not installed. Installing a Linux subsystem or changing the Next middleware to hide the Windows packaging problem is unnecessary for this short project. The existing Windows failure remains recorded; a passing Linux run is the next compatibility evidence needed.

### Deployment only after separate approval

`.github/workflows/deploy-online-test.yml` runs only via workflow_dispatch, on main, in **IT-Project-Group1/group1_project**, with the typed DEPLOY-TESTING confirmation. It does nothing in the company repository and does not run on push/PR. The source must first be reviewed and pushed with separate approval; that has not happened here.

Enter the browser-safe NEXT_PUBLIC variable values as Actions repository Variables. Enter only the approved temporary NETLIFY_AUTH_TOKEN and NETLIFY_SITE_ID as Actions Secrets. Runtime Firebase/Supabase secrets remain in Netlify function settings, outside the build job. Build tooling and workflow source still need review because repository writers can change scripts and misuse deployment credentials. The Free private-repository plan may not support all protected-environment approval features, so do not claim this is enforced two-person deployment approval.

The workflow builds on Linux/Node24, runs checks, builds the dynamic adapter artifacts offline, then manually uploads them. Confirm included Actions minutes and disable paid usage. No automatic pull/merge into the company remote occurs.

## Required Live Smoke Test

Use fictional identities. Verify student registration/sign-in; two invitation-bound organisers; pending/rejected/approved third organiser; race/capacity checks; exact-path file uploads and expiry; 10 MB boundaries; denied private reads; published picture rendering; all three voting methods; cookie once-per-browser public QR voting from another device; close/count/review/publish; capped funding and remaining budget; round deletion and asset cleanup; mobile EN/NL/de-AT; expired/revoked/disabled credentials; blocked developer routes; accurate HTTPS QR URLs. Monitor Firestore and storage usage during tests. No cloud-test success is claimed until these actually run.

## Rollback And Troubleshooting

Keep the last working Netlify deploy ID and Git commit in private operational notes. To roll back website code, use Netlify's prior deploy publish/restore action after authorisation. It does not roll back Firestore/Auth/Storage. Never restore an old ballot database while voting remains open; close public access and review backups first.

- 401/403: check fresh Firebase token, role claims, trusted profile flags, intended cloud project and exact origin. Do not broaden policies to make a test pass.
- Upload denied: confirm Firebase integration, authenticated/app_role claims, grant expiry and object metadata semantics. Verify SQL in the intended project.
- 503: check approved runtime credentials, native sharp support and function logs without printing secrets.
- Missing images after inactivity: check whether Supabase Free has paused; resume before a scheduled demo.
- Blank/static-only app: verify the dynamic adapter/functions were included.
- Quota pause: stop testing and wait for quota reset; do not enable paid billing.

Vercel Hobby's private organisation Git integration is also restricted; a switch is not an automatic fix. Cloudflare/OpenNext would need a separate compatibility review for the current Next16 Node proxy and Firebase Admin runtime and is not introduced for this short period. Do not pay for a host as a workaround without owner approval.

## Official References (Checked 22 December 2026)

- [Netlify Next.js support](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
- [Netlify function runtimes](https://docs.netlify.com/build/functions/configuration/)
- [Netlify free credits and private organisation restrictions](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/)
- [Netlify manual deploys](https://docs.netlify.com/deploy/create-deploys/)
- [Netlify CLI build](https://cli.netlify.com/commands/build/) and [deploy](https://cli.netlify.com/commands/deploy/)
- [Firebase free quota](https://firebase.google.com/docs/firestore/pricing)
- [Supabase Free limits](https://supabase.com/pricing) and [Firebase integration](https://supabase.com/docs/guides/auth/third-party/firebase-auth)
