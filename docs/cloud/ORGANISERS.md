# Organiser Setup, Approval And Recovery

> Local lifecycle extension: see [ACCOUNT-LIFECYCLE.md](ACCOUNT-LIFECYCLE.md) for reusable invitations, account management and offline owner recovery. Activation is pending approval. Once enabled, the server seals legacy setup invitations permanently; do not reopen setup or replace the recovery allowlist during a reset. The original setup instructions below remain for initial legacy installations.

The email domain is an eligibility format only. It never directly authorises organiser privileges. Firebase Authentication verifies credentials; the trusted backend owns role assignment. Cloud Supabase requires the technical JWT role `authenticated`; application roles are separately `participant`, `applicant` or `organiser`.

The invitation, approval and notification implementation now passes actual cloud checks as well as the earlier isolated emulator checks. Both configured invitations were consumed by registrations with synthetic names/passwords; bootstrap is sealed. Actual third-organiser approval/claim activation, duplicate-decision refusal, both notification feeds/independent read state, capacity denial and fourth-applicant rejection passed. Authorised cleanup removed the extra synthetic accounts and retained the two intended organisers; their private logins are in ignored `.secrets/organiser-logins.json`, never in this document. Follow [ACTIVATION.md](ACTIVATION.md) for current status and the remaining protected owner-recovery UID choice.

## Fresh Installation

Before sharing the site, the owner approves creating exactly two high-entropy private invitation tokens, each bound to a different intended `@organisors.uibk.ac.at` address. Enter the two email/token objects in the server-only ORGANISER_SETUP_INVITES_JSON setting. Tokens must be at least 24 characters; use securely generated random values, not meaningful phrases. Do not paste them into chat or public documentation. Share each privately with its intended recipient.

The setting is a JSON array containing exactly two objects, each with string fields `email` and `token`. In the dotenv file, wrap the whole JSON array in single quotes; keep JSON field names and values double-quoted. The two email addresses must be distinct. Do not put this value in any NEXT_PUBLIC setting.

The sign-up form has an optional setup invitation field for organisers. During initial setup, a matching email/token is required. Each registration transaction consumes its email slot; after two initial organisers the stored setup state is permanently closed. Removing the environment invitations later does not reopen registration. If setup is interrupted after the first account, retain the second invitation until it is used. Do not enable public access before controlled setup completes.

Existing local organiser profiles remain approved and are not rewritten or deleted. When a new request detects legacy organisers, it seals bootstrap instead of offering unprotected first positions. If legacy data already exceeds three active organisers, new approvals are blocked; the owner reviews excess accounts without automatic deletion.

## Later Applications

An eligible organiser registration creates a private applicant identity and a pending request, with no organiser permissions. Each active organiser receives an in-app notification. The bell opens the requests page, showing name, email, application time and status. Marking one person's notification as read does not mark the other person's read state.

Either active organiser can approve or reject. The transaction verifies the deciding organiser, rejects self-approval and already-resolved requests, and checks active capacity. Shared setup revision and account-query reads serialise competing decisions. Only the first valid decision wins. Approval reserves one of at most three active positions, then synchronises trusted Firebase claims. While claims are pending, permissions remain restricted; applicants can retry activation. Rejection never grants access. Both organisers see the resolved notification status. The applicant can see their own result.

If claims activation fails after the decision transaction, do not delete/recreate the account or reopen setup. Retry Activate Organiser Access or the self claim-refresh operation, then sign in again. Server permissions always compare trusted profile state. No client can update its role, invitation state, decisions or notifications directly.

## Owner Recovery And Removal

Current configuration: the owner explicitly selected one retained organiser. Its Firebase UID was verified, placed only in the protected OWNER_RECOVERY_UIDS setting and loaded by restarting port3002. The actual configuration parser accepts that single UID. Read-only before/after comparisons confirmed both Auth records and organiser profiles are unchanged; no live activate/remove action was used as a test.

The server-only OWNER_RECOVERY_UIDS allowlist identifies owner-controlled Firebase accounts. Keep one recoverable owner identity and secure host-console access. A normal organiser is not automatically a recovery owner.

An authenticated allowlisted owner may POST `/api/accounts/recovery` with JSON action `activate` or `remove` and the target UID, using its current Firebase ID token and an allowed same-origin request. Never paste the token into chat or commit it. The target must already have an eligible registered organiser/applicant identity. Activation respects the three-active-organiser cap. Removal disables application permissions, demotes claims and revokes refresh tokens. Both actions permanently seal bootstrap and create an audit entry. The target must sign in again after activation/revocation.

Ordinary vacancies are filled by approval, not unrestricted registration. Owner activation is an explicit emergency recovery path, not a public signup shortcut. If the owner account is inaccessible, use the owner-controlled Firebase console to recover/create an identity, update only the server recovery UID allowlist, redeploy approved configuration, and perform audited recovery. Do not grant roles directly from browser code or broaden Firestore rules. Creating replacement identities or changing cloud settings requires owner approval.

`POST /api/accounts/maintenance` with action `cleanup-expired` is also restricted to the recovery owner. It performs bounded cleanup of expired storage grants/abandoned objects and stale rate counters, checking counter expiry transactionally. Run it before demonstrations and at shutdown; repeat if more than one bounded batch remains. It never deletes attached proposal assets.

## Limits

Accounts use test email addresses without mailbox or enrolment verification. Do not call this verified university identity. Approval requests contain private names/emails and are visible only to the applicant and active organisers. Retain them only for the test period and necessary assessment evidence. No email, SMS, FCM, two-person approval requirement or paid workflow service is introduced.
