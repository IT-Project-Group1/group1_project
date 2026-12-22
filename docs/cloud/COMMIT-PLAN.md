# Private Team Source Commit And Upload Plan

Prepared22 December2026. **No commit or push is authorised yet.** The owner requested this concrete review before approval. This plan covers only **IT-Project-Group1/group1_project**; it does not authorise a company push, repository visibility change, billing or public hosting.

## Proposed commit

Title: **Add secure cloud testing and deployment handover**

Scope: isolated Firebase cloud Authentication/Firestore and private Supabase files alongside default local emulators; protected organiser bootstrap/approval/notifications; server token/claims checks and scoped file grants; online upload preparation/validation and private downloads; cloud rules/indexes/SQL; removal of the unused wallet demo/dependencies; manual Vercel preparation with Netlify fallback; verified activation, scoped cleanup, owner recovery and colleague/January handover instructions.

Validation already completed: lint/typecheck,313 unit tests across47 files and local/online-configured production builds;33 grouped live API/browser/file/privacy checks including actual signed-link expiry. Current owner setting was verified separately without changing either organiser account. No application code changed in this final configuration/documentation review, so successful suites are not unnecessarily repeated.

Only existing changed/deleted tracked source paths and nonignored untracked application/configuration-template/documentation paths will be staged. The full current source inventory is in IMPLEMENTATION-REPORT.md; an exact local path/hash manifest is retained under ignored `.firebase/verification/` for the final pre-commit comparison. Deleted optional wallet files are part of the commit. No generated fixtures, account passwords, actual environment values or chat will be staged.

## Protected files and material retained privately

- `.env.local`, `.env.online-test.local`, `.secrets/`, `.firebase/`, emulator exports, private backups, browser profiles, generated Next/Netlify/Vercel output and logs remain ignored/excluded.
- Only `.env.example` and `.env.online-test.example` are templates; actual Firebase/Supabase private values, service-account email/key, invitation tokens, retained passwords and owner UID are compared in memory against upload candidates and history. Values are never printed or included in this report.
- Existing company/course licence and brand notices remain. Team portraits, names and Git identities already in source/history are **private course material**, not cleared public assets. Public redistribution still requires the separate PUBLIC-REPOSITORY-REVIEW.md gates. This approval request concerns a private team source upload only.
- Last reviewed dependency audit:0 production findings,14 development-tool findings. Development-tool advisories are documented; a clean production audit is not a full security certification.

## Exact execution after approval

1. Recheck main, unchanged reviewed path/hash manifest, empty/unexpected staging state, private-file exclusions and that the team remote still names the intended repository. If source changed after review or a secret appears, stop and review the change before committing.
2. Stage **only the reviewed manifest paths**, including the two removed demo files; inspect the staged filenames/diff for unexpected content. Never use an unreviewed blanket add or stage ignored files.
3. Create the local main commit with the proposed title. Record its full commit ID.
4. Confirm team/main is an ancestor of the new local main. If remote history changed, stop for review rather than force-pushing.
5. Upload only:

   ```powershell
   git push team main
   ```

6. Verify remote team/main equals the new local main, working-tree/staging state is explained and upstream remains **origin/main**. Do not add `-u`, run pushboth, push other branches or contact the company remote for an upload.

## Current boundaries

Local branch: main. Base HEAD/team main: f1168b8. Existing origin remains `https://github.com/opencharities-innsbruck/group-01.git`; team remains `https://github.com/IT-Project-Group1/group1_project.git`. The current cloud implementation is still uncommitted; colleagues cannot get it from the remote until the approved upload completes.

No changes to remotes, Git configuration, company repository, repository visibility, Firebase policies, cloud data or billing form part of this source-only operation. No deployment command will run. The prepared hosting workflows remain manually triggered and Vercel automatic Git deployments remain disabled.
