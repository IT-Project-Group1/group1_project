# Team Development And Ownership

This temporary university prototype is owned and monitored by the project owner. Online testing is planned until approximately 14–21 January 2027. Keep the company licence, brand rules and course handover process intact; a private repository does not automatically authorise redistribution or public asset use.

## Start In VS Code

Install Git, Node.js 24 and Java 21. Clone the private team repository after the owner grants your GitHub account access:

```powershell
git clone https://github.com/IT-Project-Group1/group1_project.git
cd group1_project
code .
npm ci
Copy-Item .env.example .env.local
npm run emulators
```

Open a second VS Code terminal and run `npm run dev`. Each developer has independent local accounts and data. Ask the owner privately for controlled organiser invitations for your fresh local installation. Enter those in your own ignored `.env.local`; do not share passwords or environment files through Git. VS Code is the editor; Node and Java are still required runtimes. Your own Codex or Claude account is optional. No access to another person's conversation history is needed.

## Git Workflow

Use `main` only under the current team preference. Coordinate who edits overlapping files; use a clean working tree before pulling. Review `git status`, then `git pull --ff-only origin main` in a fresh team clone. In that clone, `origin` naturally points to the team repository. In the owner's existing workspace, **origin remains the company repository and team remains the organisation repository**. Do not rename or overwrite them.

After reviewing source changes and running checks, commit only the intended source paths. Never use an unreviewed `git add .`; exclude `.env*` values, `.firebase`, accounts, database exports, private backups, credentials and chat transcripts.

For the owner's workspace, independent authorised uploads are:

```powershell
git push team main
git push origin main
```

The second command requires separate authorisation to update the company repository. The optional existing `git pushboth` alias pushes origin first, then team; run it only when **both** destinations are explicitly authorised. It is not executed automatically.

If histories diverge, stop the fast-forward pull. First commit or safely preserve local work, fetch the intended remote, inspect `git log --oneline --graph --all`, then agree on a merge on `main`. Resolve and test it before an authorised push. Never force-push, rewrite shared history or automatically copy team changes into the company repository.

## Access And Deployment

The chosen primary workflow is native **Vercel Hobby automatic main deployments**, conditional on authorised public team-repository release. The owner retains the Vercel account; colleagues use their own GitHub identities/repository access without paid Vercel seats for public-repository collaboration. See [VERCEL-AUTOMATIC-DEPLOYMENTS.md](docs/cloud/VERCEL-AUTOMATIC-DEPLOYMENTS.md) for permission gates, main-only rules and setup. This local configuration is not activated or uploaded yet. Netlify remains a manual fallback.

The owner retains organisation ownership, repository admin, Firebase project ownership, Supabase organisation ownership, Vercel account ownership (Netlify if used as fallback) and recovery access. Friends receive only the repository access needed. Keep MFA and recovery codes under owner control. Do not share the owner's GitHub, AI or cloud login.

Netlify Free does not provide free Developer team seats or native integration with this private GitHub organisation repository. A manual GitHub Actions workflow can let trusted repository writers initiate deployments using a stored deployment token, while the owner retains the Netlify dashboard. This token is powerful: anyone able to alter workflow code can potentially exfiltrate it or deploy malicious code. Use only a temporary dedicated testing account/token, review workflow edits and revoke the token after the test period. Do not put Firebase private keys or the Supabase secret in Actions when only public build configuration is needed.

Monitor included GitHub Actions usage and keep paid usage disabled. The retained Netlify deployment workflows run manually only. Native Vercel integration is separate: after explicit activation approval, trusted team/main pushes intentionally build/deploy automatically, while other branches are excluded by the prepared Git rules. Run the required source checks before pushing; native deployment does not automatically wait for CI.

Required checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Read `AGENTS.md`, `INTEGRATION.md`, `BRAND.md` and the cloud guides before changing configuration. Cloud migrations, policy publication, billing and deployment require owner approval. Do not open student pull requests into OpenCharities repositories.
