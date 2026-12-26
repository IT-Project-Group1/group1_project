# Vercel Hobby — Automatic Main Deployments

> Current operations (26 December 2026): use [FINAL-HANDOVER.md](FINAL-HANDOVER.md) for the existing deployed application, Elias/team workflow, owner recovery and final approval gates. The setup/import actions below are retained technical references, not instructions to recreate projects, reopen bootstrap, republish policies or change visibility. Actual Vercel plan/usage and organisation-repository eligibility still require dashboard confirmation; no paid upgrade is authorised.


Prepared22 December2026 for temporary non-commercial university testing until approximately14–21 January2027. **Preparation only:** no visibility change, commit, push, Vercel project creation, public deployment or billing action was performed. Existing Firebase/Supabase policies, protected settings, accounts and emulator data are unchanged.

## Supported workflow and its conditions

Vercel documents free collaboration for **public repositories**. Its paid membership/commit-author checks concern private repositories, and a private GitHub organisation repository cannot use Hobby Git integration. Therefore the proposed workflow is supported **after authorised public release of IT-Project-Group1/group1_project**: trusted colleagues author/push their own commits to main, and Vercel builds them without paid Developer seats. GitHub Admin status is separate from Vercel team membership; it does not give a colleague the owner's hosting dashboard or recovery rights. Keep those under the owner's account. [Public collaboration and private-repository distinction](https://vercel.com/docs/accounts), [Git restrictions](https://vercel.com/docs/git).

This verifies documented support, not a live deployment. A real colleague-authored main commit must still be checked after approved activation. Use each person's genuine GitHub identity and verified commit email/GitHub noreply address. If Vercel requests identity association, connect that person's own free Vercel/GitHub account; do not share the owner's login, falsify authorship or accept a paid-seat upgrade. Stop to diagnose any unexpected public-repo author block. [Identity guidance](https://vercel.com/docs/deployments/troubleshoot-project-collaboration).

Hobby must remain eligible for personal/non-commercial use. This unpaid university prototype is the intended scope; an operational company service or changed purpose needs eligibility review. All providers have finite free quotas, so zero cost does not guarantee uninterrupted availability. Keep Firebase Spark, Supabase Free and Vercel Hobby; no trials, paid seats/add-ons, payment card, automatic recharge or paid domain. [Hobby eligibility](https://vercel.com/pricing).

## Prepared configuration

`vercel.json` retains native Next.js, `npm ci`, `npm run build`, Frankfurt functions and no credential values. Only the Git deployment selection changes:

```json
"git": {
  "deploymentEnabled": {
    "main": true,
    "**": false
  }
}
```

Vercel uses minimatch branch rules, leaves unspecified branches enabled and lets a matching true rule win. Thus main matches both rules and is enabled; other valid branches, including slash-separated names, are disabled by the catch-all. This controls automatic Git-triggered deployments, not manual dashboard/CLI/hook capabilities. A trusted repository Admin can change this file; it is not an immutable security boundary. [Rule semantics](https://vercel.com/docs/project-configuration/git-configuration).

No new GitHub Actions deployment workflow, Vercel token or paid cloud function is needed. Retained Netlify workflows remain manual fallback only. Existing source CI runs independently; native Vercel deployment does not automatically wait for those CI checks. Contributors must run the project's required checks before pushing main under this direct-main workflow.

## Publication permission gates — still outstanding

1. **Company/course written authority:** LICENSE-NOTICE currently grants course use, awaits founder confirmation and restricts branding outside the course. Obtain permission for publicly redistributing the starter and modified source, course/company docs, API contract, fixtures, brand components/tokens/name/wordmark and the branded public test website. Confirm required attribution/licence wording; do not add an open-source licence without authority.
2. **People/assets/history:** obtain consent for team names and original/edited portraits in both the public website and downloadable Git history; resolve stock-photo licence/credit/metadata review, Git author identity disclosure, assessment PDF/screenshots and older binary versions. A zero secret-pattern scan does not supply these permissions. No assets/history were silently removed or rewritten.
3. **Remote/public-content review:** before visibility change, review the team repository's full published branches/tags/history, releases, Actions logs/artifacts, issues/wiki and integrations. Keep local secrets, emulator data, private backups, invitations, account passwords and chats out. Recheck secrets against the final intended public tree/history. See PUBLIC-REPOSITORY-REVIEW.md for the known remaining material review.
4. **Owner action approvals:** separately authorise committing/uploading this configuration, changing only the team repository to public, connecting/creating the Hobby project and the initial public deployment. The current request authorises local preparation only. A GitHub visibility change is not reversible in the sense of retracting copies already downloaded.

Keep the company repository private/unchanged and preserve both existing remotes. If any gate is unresolved, retain the private team repository and defer this native Hobby path. Do not select a paid workaround.

## Dashboard sequence — only after the relevant approvals

1. **GitHub owner control:** keep organisation ownership and MFA/recovery under the owner. Confirm the trusted colleagues have the intended team-repository permissions and their own GitHub accounts; no shared account. Repository Admin includes powerful settings/code access, so review organisation restrictions around deletion, transfer and visibility while retaining the agreed trust model. No permission grants were made here.
2. **Approved source upload:** from the owner's workspace, commit only the reviewed new config/docs after approval and push only to team/main. Origin remains the company remote; do not run pushboth. In a colleague's fresh team clone, origin naturally points to the team repository. The existing cloud implementation is already uploaded as8a40fc65ea6312b8cff939b63064851ed072e60b; this automatic-deployment change is not uploaded yet.
3. **Approved public visibility:** once written release authority and the source/history review are complete, open GitHub **IT-Project-Group1/group1_project → Settings → General → Danger Zone → Change repository visibility → Public**. Confirm that exact repository name, not the company repository. This action itself needs the owner's explicit approval; do not do it merely to test whether Hobby accepts the repository.
4. **Owner Hobby account:** sign in to Vercel with the owner's GitHub account, retain MFA and verify the plan is Hobby. Do not start a Pro trial or invite colleagues as paid Vercel members. GitHub-side collaboration remains separate from the owner-only host dashboard.
5. **Install native integration narrowly:** under Vercel **Add New → Project**, connect GitHub and authorise the Vercel GitHub App for **only IT-Project-Group1/group1_project** where repository selection is available. Approve the organisation installation as owner if prompted. Do not grant the company repository or import a duplicate source-copy project.
6. **Import/build fields:** import the team repository into the owner's Hobby scope. Select **Next.js**, root `./`, Node24.x, install `npm ci`, build `npm run build`; leave Output Directory at the framework default so the custom `.next-online-test` directory is detected. Keep the free vercel.app hostname and single Frankfurt region from vercel.json. Do not set static export, SPA rewrites, Netlify output/runtime variables or a paid image/function product.
7. **Production environment only:** enter the public settings listed below and actual existing project values. Set a fixed HTTPS project hostname as NEXT_PUBLIC_APP_URL. Add backend values as protected Production variables, marking them sensitive where available. Leave Preview/Development unconfigured unless separately approved. Vercel build code can access Production variables: only trusted reviewed source may build with them. Never upload `.env.online-test.local` itself.
8. **Origins/domains:** add the chosen vercel.app hostname to Firebase **Authentication → Settings → Authorised domains**. Set Vercel APP_ALLOWED_ORIGINS to that exact HTTPS origin. Keep the existing Firebase project, third-party integration, private buckets, claims, reviewed policies/indexes and owner UID. Do not change the local port3002 settings. Preview/random hostnames are not implicitly authorised. Changes to public URLs require rebuilding.
9. **Git controls:** in the Vercel project settings, confirm the connected repository is the team repository and set **Production branch = main** under Environments/Production (or Git's Production Branch setting if presented there). Confirm the pushed vercel.json contains main=true and catch-all=false, and remove any obsolete always-skip Ignored Build Step that would suppress main. Do not configure deployment hooks or a separate CI deployment token. Keep external fork/PR authorisation safeguards; do not approve unreviewed forks with secrets, and do not supply Preview credentials.
10. **Initial deployment approval:** the import's **Deploy** button creates a real public deployment even though routine Git rules are configured. Stop before it until initial deployment is approved and permissions/origins/settings are ready. After approval, verify the exact main commit and deploy. Check build output, Node24/native sharp, function bundle/tracing/privacy and the final public hostname. Those Vercel-specific checks have not run here.
11. **Colleague-authored acceptance:** after activation approval, have a colleague make one reviewed harmless source/documentation commit on main using their own verified GitHub identity and push to the team repository. Confirm Vercel shows that exact SHA/author, builds automatically, targets Production and updates the stable site URL. Confirm no paid membership request or plan change occurs. Check non-main/PR automatic deployment filtering without creating new branches merely for this preparation; any deliberate branch/fork test needs a separately agreed test procedure.
12. **Focused hosted smoke test:** verify sign-in/claims, one proposal with original image/private PDF, organiser review, a ballot, close/count/publish, private-denial checks and an external-device link/QR on the actual host. The completed localhost/cloud acceptance need not be repeated in full. Retain the previous successful deploy for rollback; website rollback does not restore databases or storage.

Once the owner approves automatic-deployment activation, routine trusted team/main pushes intentionally become deployment actions under the team's agreed process; the earlier manual-per-deployment workflow is superseded. Until that approval and setup, this prepared file does not authorise publishing anything. Advise colleagues before enabling it, especially because repository Admins can alter source/build scripts and thus access Production credentials through a malicious build.

## Exact Production variable names

Public, intentionally browser-visible identifiers:

```text
NEXT_PUBLIC_APP_ENV=online-test
NEXT_PUBLIC_FIREBASE_EMULATORS=false
NEXT_PUBLIC_FIREBASE_PROJECT_ID=group1-testing
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_APP_ID
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_APP_URL
```

Private/backend values, entered privately from the existing approved configuration:

```text
FIREBASE_ADMIN_PROJECT_ID=group1-testing
FIREBASE_ADMIN_CLIENT_EMAIL
FIREBASE_ADMIN_PRIVATE_KEY
SUPABASE_SECRET_KEY
APP_ALLOWED_ORIGINS
OWNER_RECOVERY_UIDS
```

The Supabase browser key must start sb_publishable_; the secret key must never be in a NEXT_PUBLIC field. Preserve private-key newlines/escaped newlines. Bootstrap is sealed and the two intended organisers already exist; do not generate or publish fresh invitations to activate hosting. Stripe/sandbox/wallet values and emulator endpoints are not needed online.

## Free operation and January shutdown

Check Hobby Usage and Firebase/Supabase quotas before demonstrations. The checked Hobby allowances include100GB fast transfer,1million function invocations,4CPU-hours and a100-deployment daily cap; included resources are shared and may pause when exhausted. Do not upgrade or enable overages to avoid a pause. [Current Hobby limits](https://vercel.com/docs/plans/hobby).

Around the agreed14–21 January2027 end date, follow BACKUP-AND-SHUTDOWN.md: close participation, take authorised verified private backups, disable automatic deployments/disconnect the integration, unpublish/pause public deployments and revoke temporary credentials after approval. Keep the company project and original emulator data intact. Source visibility does not retract existing public copies. No shutdown, reminder or paid service was scheduled.

Additional references: [Native GitHub integration](https://vercel.com/docs/git/vercel-for-github), [production Git settings](https://vercel.com/docs/project-configuration/git-settings), [environment variables](https://vercel.com/docs/environment-variables).
