# Account lifecycle implementation and activation

Updated: 23 December 2026. Scope: temporary university testing, ending approximately 14–21 January 2027.

## Current status

Implemented locally in group-01 on main. The previously planned manual cloud reset is paused. No cloud accounts, records, policies, storage objects, billing or Vercel deployment were changed for this implementation. No commit or push was made. Existing protected environment files and organiser credentials remain intact.

Local review: http://localhost:3001/en/account/edit. Organiser dashboard: http://localhost:3001/en/account/users. Offline recovery: http://localhost:3001/en/owner-recovery. Dutch and Austrian German equivalents are available. The existing development server remains available on port 3001.

The deployed website still runs the previously approved source until a separately approved team-only push/deployment. Do not treat these local changes as already activated online.

## Implementation plan and completed scope

1. Keep profile editing and sign-out, add password changes, recent authentication, deletion previews and durable continuation receipts.
2. Add organiser user management, search/filter, pending applications, approval/rejection, suspension/reactivation, demotion, owner-only deletion/reset links and audit records.
3. Use server-created, email-bound, single-use invitations with a 24-hour expiry. Registration, approval and reactivation share transactional capacity coordination.
4. Add account-independent owner recovery and a previewed, resumable account-only reset. Preserve all project and funding data.
5. Test against new memory-only emulators, test online-specific storage failures with a stub, build both modes, check real production runtime with read-only/negative requests, and inspect credential exclusions.
6. Activate cloud rules/indexes and perform synthetic live acceptance only after separate approval. Perform an actual account reset only after final owner confirmation.

## Website use

### Personal account settings

Open My Profile → Edit Your Profile. Password changes and account deletion share this page. Edit first and last names through the existing profile editor. The email address remains the fixed login identity. Password changes require the current password and an eight-character minimum for the new password. Firebase performs reauthentication and the password update; the server revokes existing refresh sessions, then the browser signs out.

For self-deletion, select Delete Account and confirm the Cancel / Delete Account dialog. No preview, typed phrase or offline recovery key is required, including for protected owners. Firebase recent authentication is enforced server-side; only stale sessions are asked for the current password. Successful deletion signs out and returns to the locale homepage. Durable deletion receipts still support retries if a step fails. Historical records and upload-grant revocation retain the existing semantics. Administrative deletion of other users and bulk account resets keep their separate safeguards.

### Organiser administration

Open the organiser profile menu → User Management. Counts appear first; organiser/applicant search and filters are inside Manage organiser accounts. Student identities and presence are not listed. Enter the current organiser password before each mutation. Password fields clear after each operation. Protected owners are labelled and ordinary organisers cannot alter them. Self-deletion uses personal settings, never the administrative delete action.

Ordinary organisers can approve/reject applications, suspend/reactivate non-protected other users, remove organiser privileges and issue ordinary organiser invitations. Only protected owners can permanently delete another user or generate another user's password-reset action link. Such links are private, shown only in the authorised response, and must be delivered privately. No paid mail provider was added; the website does not claim to send emails. Reset links are Firebase action links and can be used without knowing the user's password.

Demotion creates a pending application so reinstatement can follow the existing approval process. Auth/claim update failures leave the profile pending and deny normal access. The owner can retry; a two-minute operation lease protects against overlapping requests or interrupted serverless executions. Suspended organisers do not occupy active slots; reactivation must obtain a free slot transactionally. Pending activation reserves its slot, preventing overbooking during a service failure.

Demonstration organisers/professors/team members register themselves using privately authorised aliases ending in `@organisors.uibk.ac.at`, as supported by the existing sign-up flow. This is not university SSO or proof of mailbox ownership. The invitation or another organiser's approval grants privileges; the domain alone never does. Student registrations retain their existing domain requirement and have no numeric account cap.

### Invitations

Create an invitation in User Management, copy the private token once, and privately give it to the intended recipient. The recipient uses the existing organiser Sign Up form and enters that token. A consumed, expired or wrong-email token is rejected. An ordinary organiser invitation never grants owner recovery access. Invitation issuance does not reserve capacity: redemption can fail if three organisers are already active.

Without an invitation, eligible organiser registrations become applicants. Approval still requires another active organiser. An empty organiser list never promotes anybody. Initial legacy environment invitations remain supported only before lifecycle activation; activation permanently seals their old bootstrap state, so stale deployment environment values cannot reopen setup after a reset.

## Deletion semantics

Auth and Firestore/Supabase do not provide one shared transaction. The implementation therefore uses a recorded, fail-closed state machine rather than promising cross-service atomic deletion.

| Stage | Action | Retry behaviour |
| --- | --- | --- |
| Authorise | Verify fresh authentication (five minutes), authority, target and explicit phrase. Atomically mark the profile disabled/deletion-pending and create a private job. | Duplicate active deletion is rejected; owner can resume the original job. |
| Block | Disable Auth, revoke refresh tokens, revoke online Supabase upload grants. | Failure leaves the job at this stage and the profile blocked. |
| History | Move ballots to a stable opaque identifier without changing choices/timestamps; write an email-HMAC voting marker. Anonymise account references in proposal/evidence/round records. Replace evidence's original filename. | Idempotent writes preserve totals and published results. |
| Personal | Remove profile/application/notifications, invitation records for the email, local/cloud upload reservation records and account-specific rate counters. Anonymise actor references in retained audit/application records and remove consumed legacy email references. | Repeating missing-document deletes is safe. |
| Auth | Delete the Firebase user; remove dynamic owner membership and finish the anonymous job receipt. | `auth/user-not-found` is success, allowing recovery after a partial external failure. |

Projects, proposal descriptions, submitted evidence, images, other storage objects, ballots, scores, budgets, funding allocations and published results are retained. User-written project descriptions/links and embedded information in submitted files are project content; this feature does not attempt automated semantic redaction of those files. Storage cleanup is a separate operation and is not included in an account reset.

The server-only HMAC marker prevents a deleted/re-registered email from voting again in a round already voted in. Historical ballots move atomically to the anonymous identifier, preserving vote counts. The HMAC salt and marker collection are private, never browser-readable. A new Auth identity is not given the deleted identity?s private ballot choices; a duplicate voting attempt receives the existing already-voted error. This is pseudonymisation for integrity, not a claim that every retained project or file is anonymous. A different authorised email is a different identity; public QR voting retains its existing device-based limitations.

Profile checks block deleted/suspended/pending accounts on server operations; Auth refresh sessions are revoked. Already issued signed document URLs may remain usable for their existing short lifetime (60 seconds). A Firebase JWT cannot be erased from a third-party verifier: pending Supabase upload grants are explicitly revoked; if Supabase is unavailable, deletion remains incomplete and retryable, and those previously issued upload grants retain only their existing expiry. Do not claim instant global invalidation of every previously issued URL/JWT.

## Owner recovery and lockout protection

The existing protected `OWNER_RECOVERY_UIDS` configuration remains the initial authority. A current protected owner opens User Management, reauthenticates, chooses Generate / Rotate Recovery Key, and securely stores the one-time-displayed value outside the website. Only its digest is stored in the private control document. Rotation invalidates the previous key.

Account reset and offline protected-owner recovery require possession of this key; normal owner self-deletion does not. Recovery remains available at `/en/owner-recovery` without a Firebase login. Use it to issue a fresh email-bound owner-bootstrap invitation, then register that account yourself through the normal website. The new UID becomes a protected owner in a server-owned Firestore allowlist. No new Vercel UID configuration, Firebase console account creation, invitation environment edit or Codex intervention is required for subsequent reset/recovery cycles. Keep the offline key in a password manager and a separate private backup; losing every copy after deleting every owner requires the credential-controlled offline invitation command documented in FINAL-HANDOVER.md.

Fresh local installations without an existing protected owner can explicitly run `npm run owner:local-key` once, inspect `.secrets/local-owner-recovery.json` privately and restart the local server. This writes only local protected configuration, refuses online/Vercel mode and refuses to overwrite a configured key. Do not run it against an existing installation merely to test. No key was generated or protected environment changed during this implementation. Online recovery is enrolled by the existing configured owner, not by this local script.

## Account-only presentation reset

1. Save and verify possession of the offline key before changing any accounts.
2. Open Owner Recovery, enter the key and request a preview. Review the affected account list and record counts. The preview includes Auth users and orphan profiles/applications/notification parents.
3. Type `RESET DEMO ACCOUNTS` and confirm. The server verifies that the account set still matches the preview, records that fixed set and enters account-maintenance mode.
4. Continue/retry until complete. Each call does bounded work and uses a private lease. The screen processes a short series of calls per click; larger resets can require another click. Reopening Owner Recovery → Check for Interrupted Reset recovers its identifier without any website account.
5. All old reusable invitations are invalidated; legacy bootstrap stays sealed. Project/voting/funding/storage records and the recovery key/salt remain.
6. Issue a new protected-owner invitation and register yourself independently. Then invite or approve the other organisers. Three active positions remain the maximum.

Direct Firebase Auth sign-ups are a platform endpoint and cannot be atomically paused by this website without changing project settings. Accounts created outside the captured preview are never silently added to a destructive reset. After completion, review User Management for incomplete/new registrations and explicitly preview another reset if appropriate. Normal application registration and administrative/voting operations are blocked while a reset is active.

## Private database additions

| Path | Purpose |
| --- | --- |
| `givingAccountControl/state` | Shared capacity revision, HMAC salt, recovery digest, dynamic protected owners and reset maintenance marker. |
| `givingAccountInvitations/{tokenDigest}` | Email binding, expiry, consumption and separately authorised owner-bootstrap flag. No raw invitation token stored. |
| `givingAccountJobs/{id}` | Durable deletion phase, short worker lease, hashed continuation capability and anonymous completion record. |
| `givingAccountResets/{id}` | Previewed reset scope, per-account progress and short lease; identifiers pruned at completion. |
| `givingAccountAudit/{id}` | Administrative action/time/actor/target; account references anonymised on deletion. No passwords, raw keys or reset links. |
| `givingVoteLedger/{roundId}/identities/{emailHmac}` | Private duplicate-vote protection across account deletion/re-registration. |

All are default-denied to Firebase clients. Node-only server code verifies Firebase tokens with revocation checks and trusts server-owned profiles/claims. Offline recovery is a separate high-entropy capability, origin-checked, rate-limited after verification and never automatically enabled by an empty database. Deletion receipts can continue only one already-authorised job. Ordinary organisers cannot add protected owner UIDs or create owner-bootstrap invitations.

## Verification evidence (historical implementation record)

For deployed status, focused Firefox/WebKit results, current owner-key readiness and reset approval gates, use FINAL-HANDOVER.md and PRODUCTION-VERIFICATION-2026-12-26.md. The implementation and activation records below describe their earlier checkpoints.

- Lint and TypeScript: passed in the final combined verification pipeline.
- Unit/regression suite: 317 passed; 11 acceptance cases deliberately skipped without the isolated-emulator flag.
- `npm run test:account-lifecycle`: 11 separate acceptance cases against fresh Auth 9599 / Firestore 8588 / Storage 9299, demo project only. This command refuses occupied verification ports or existing emulator data; it imports/exports nothing and shuts down its own services. Java 21 and Node 24 were used.
- Acceptance covers competing invitation redemptions, expiry/email binding/consumption, capacity, protected owner authorisation, approval/demotion/replacement, suspension/reactivation, Auth partial failures, Supabase grant-revocation failure via stub, password changes/session revocation, private password-reset action links, actual Firestore rule denial, retained ballots/results, email re-registration retained file objects, denied uploads after revocation, lost-owner-receipt recovery, interrupted deletion adoption, and full reset plus account-independent bootstrap.
- Both local and online-test production builds passed on the final source. Local build uses `.next-verification`, preserving the development server.
- Actual online-test `next start` with native require(ESM) disabled: 31 read-only/negative-authentication/new-page checks passed. No valid user credentials or cloud writes used.
- Fresh headless Chrome: 18 signed-out new-page checks (three pages × three languages × desktop/mobile), no uncaught exceptions or horizontal overflow. Authenticated browser interactions remain a focused manual/live acceptance item; API/service/rule acceptance is automated.
- Live read-only configuration/connectivity: Firebase Auth/Firestore and Supabase passed; buckets remain private and anonymous private Firestore access denied. The final read-only inventory confirms two Auth users and two profiles, both intended organisers enabled, and no new cloud lifecycle control document. Live destructive lifecycle tests remain unapproved and unperformed.
- Deployment artifact scan: 1,455 files checked, zero findings. Source candidate scan: all 54 modified/new files, zero protected-value findings; nothing staged. Two private login emails in the earlier runtime note were redacted. Re-run these checks before any authorised commit or deployment.

Non-blocking maintenance notices remain: existing Google authentication deprecations, Vite's future config-loader notice and firebase-tools' future Java 25 requirement. No dependency or authentication configuration was changed just to silence warnings.

## Activation actions requiring approval

1. Approve publication of the reviewed `firestore.cloud.rules` and `firestore.cloud.indexes.json` exclusively with the existing `firebase.cloud.json` target `group1-testing`. The new collection-group notification lookup needs the `items.requestUid` index; preserve both existing indexes. After separate approval, the exact command is `npx firebase deploy --project group1-testing --config firebase.cloud.json --only firestore:rules,firestore:indexes`. Stop if it proposes deleting any existing index. No Supabase policy/schema changes are required.
2. Approve a controlled synthetic cloud lifecycle acceptance run, with an explicit fixture scope and cleanup plan. Use dedicated synthetic accounts/proposals/rounds only; never reset or delete the two existing organisers as a test. Test normal/private files with the existing private policies. Obtain separate final approval for an actual all-account reset.
3. Approve commit/push exclusively to `team main` after a final candidate security review. Preserve `origin` and `origin/main` upstream. A team/main push may trigger the existing Vercel automatic deployment; account for this explicitly in that approval. Never run pushboth.
4. Existing Vercel Firebase/Supabase environment values remain in use. No new cloud environment secret is required for the recovery key; its digest is in private Firestore. Keep the existing initial owner UID until the new owner has been registered and verified, then review obsolete identifiers/invitation/password backup files privately. Do not expose or prematurely delete those records.
5. After approved deployment, perform the focused live UI acceptance with synthetic accounts, enrol/save the owner's recovery key, then separately confirm the intended account reset scope. Preserve the January backup/shutdown process in BACKUP-AND-SHUTDOWN.md.

All new UI copy/translations are a first pass for team review. No branding, photographs, team details, footer, original routes or unrelated functionality were removed or restyled. No new package, paid service, Cloud Function or cloud Firebase Storage was introduced.

## Changed-file inventory

[ACCOUNT-LIFECYCLE-FILES.json](ACCOUNT-LIFECYCLE-FILES.json) lists all 54 local modified/new files (31 modified, 23 new). This includes the pre-existing runtime-warning documentation change, with its private login-email identifiers now redacted. No files were staged or removed. `git diff --check` passes. Main remains at `16248dfca08c12eac769aa8b4e72df472ae944fc`; both remotes and `origin/main` upstream are preserved.

## Navigation and privacy refinement

Profile editing, password changes and account deletion now share `/account/edit`; the old `/account/settings` URL redirects there with the selected locale. My Profile has a single Edit Your Profile action. User Management is a separate organiser profile-menu item, removed from funding-round tools. Its default view shows two flat cards (organiser places used out of three, with available positions; and total registered students), then a divider and two icon/chevron rows for invitations and organiser account management. Selecting a row opens only its required controls below. The API returns no student identity records or sign-in presence; only organiser/applicant records are included in expandable administration. Invitation instructions explain the one-use code and recipient sign-up step. The header notification graphic is 16px with a compact count while its touch target remains 44px.

The navigation/privacy refinement passed lint, TypeScript, all 317 unit/regression cases and the 11 isolated acceptance cases. Acceptance now asserts that organiser overview responses contain the student count but no student identity records. Both builds, 31 runtime checks and 18 signed-out language/viewport browser checks passed. The former settings route returns a locale-preserving 307 redirect to Edit Your Profile. No cloud data, policy, environment, commit or push changes were made.

## Reference layout refinement

The User Management overview now follows the provided two-card layout: shield and graduation-cap icons, organiser places as used / 3, pluralised available-position text, and the total registered student count. A divider separates two administration rows. The extra total-accounts card and generic administration disclosure were removed. All figures still come from the authorised account API; the visual reference values were used only in private rendering fixtures, never application data. Existing organiser actions, protected-owner recovery, invitations and audit remain accessible through the respective row. Six private component layout checks covered desktop/mobile and all three locales without overflow. Lint, TypeScript, 317 unit cases, both builds, 31 runtime checks and the 1,455-file artifact scan passed. No backend or cloud configuration was changed for this visual refinement.
