# Preserve The Project And End Online Testing

The temporary test period ends approximately **14–21 January 2027**. These are instructions, not scheduled or executed actions. Agree on the actual shutdown date with the owner. Never delete live records/resources without explicit approval.

## Before Each Important Demonstration

Confirm all services remain Free/Spark, check usage, check Supabase has not paused and perform one end-to-end synthetic smoke test. Keep an authorised private backup before destructive round deletion or cloud configuration changes. Do not make a paid upgrade to avoid a quota outage.

## Source Preservation

With separate commit/push approval, preserve reviewed application source and docs in the team repository (private unless public release is separately cleared). Keep origin/company and team remotes intact; synchronise company source only when explicitly authorised. Record the final working commit and dependency lockfile, Node24/Java21 requirements, rules/indexes/SQL and deployment instructions. Do not add credentials, chat, user data or runtime artifacts to either repository. A Git source backup does not include Firebase or Supabase records.

## Existing Local Data

Leave the actual running local suite unchanged while taking source copies. To make a local data backup when approved, stop its emulator launcher normally with Ctrl+C and wait for the export into `.firebase/local-data` to complete. Copy that entire private export to protected offline storage, including Auth/Firestore/Storage export metadata and files. Do not commit it, attach it to chat or include it in a friends' source ZIP. Never replace local data with a cloud backup automatically.

## Optional Free Cloud Snapshot

Managed Firestore backups/PITR/TTL are not used; they require billing. A prepared read-only helper can read the application records and referenced private assets using already-approved credentials. **It has not been run against the cloud.** Stop new submissions/voting and unpublish the test website first so the multi-service snapshot is consistent. It is not a transactional point-in-time backup.

After separately approving private cloud data access, fill the protected `.env.online-test.local`, use Node24, and run:

```powershell
node scripts/cloud-backup.mjs --confirm-private-backup
```

It writes to ignored `.firebase/cloud-backups/<timestamp>/`, with Firestore records/subcollections, Auth identity metadata/UIDs/custom claims and referenced Supabase files. Rate counters are excluded. It deliberately does not export passwords, password hashes, refresh tokens, service-account private keys or environment values. It stops if the controlled-test record limit is exceeded. A MANIFEST.json with complete=true is required; incomplete directories are not valid backups. Check expected record/file counts and open a small approved sample privately.

Auth metadata is **not a password-restorable Auth backup**. Restoring to a different Firebase project needs reviewed identity recreation/re-enrolment and UID mapping; never claim passwords are preserved. Firestore SDK timestamps require type-aware restoration. Orphan/unreferenced bucket files are not included; owner maintenance and retention review should run before the final snapshot. Supabase grant policies are source-controlled SQL and must be reapplied only with approval; expired grant rows need not be restored.

Copy the completed backup to owner-controlled encrypted storage outside the development machine, restrict access and document a deletion/retention date. This backup contains private names, emails, evidence and ballots; Git ignore is not encryption. A second trusted person can verify counts without receiving credentials. Do not upload it to the private code repository or an unapproved shared service.

## Restoration Plan

Keep local source runnable independently after online shutdown. Test source restoration in a fresh folder with `npm ci`, local emulators and fictional identities. Keep the original local export separate and preserve its metadata.

For a future cloud restore, first get owner approval and select a dedicated test environment. Keep it closed to users, create approved identities/UID mappings, review a type-aware Firestore import, re-upload private objects, reapply reviewed rules/SQL and reissue new credentials/claims. Revalidate counts, funding, ballot privacy and ownership before opening access. No automatic cloud import or destructive restore script is provided; that avoids accidental overwriting of the existing local/cloud data during this short project.

## Shutdown Checklist For The Owner

1. Announce the agreed test end date. Close submissions and voting; finalise assessment results as agreed.
2. Take and verify the authorised private backups above and save final non-sensitive assessment evidence.
3. Pause/unpublish the selected Vercel project (or Netlify fallback) so external users cannot continue using old deployments. Include old deployment URLs when checking access. Save any needed deploy identifiers first.
4. Disconnect/disable host Git deployment access and hooks; disable any manual deployment workflow and revoke any temporary host token. Remove Actions deployment secrets if configured and review remaining repository writers. Preserve owner control and source history. The Vercel proposal does not require sharing a token with friends.
5. After approval, restore deny-all cloud Firestore client rules and remove/disable the Supabase upload policy; revoke the dedicated server service-account key and Supabase secret used by the host. A Firestore rules change alone cannot stop Admin SDK access: server credential revocation/unpublishing is required too.
6. Revoke active test sessions/disable test Auth users through the authorised console process if required by retention decisions. Do not touch unrelated Firebase/company projects or local accounts.
7. Remove runtime secrets from the host and protected local online settings when no longer needed. Keep only the approved offline recovery information.
8. Pause or delete the Supabase/Firebase test resources only after explicit owner approval, verified backups and retention review. Deletion is irreversible; do not use deletion as the first shutdown step. Keep all plans Free/Spark and cancel any accidentally enabled add-ons.
9. Keep source and installation instructions for future assessment review; set a specific owner-approved date for deleting private backups, account data and evidence that no longer need retention.

## Free-Plan Limits And Reliability

Firestore's free quota is 1 GiB stored, 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day and 10 GiB outbound/month. Admin requests and backups count too. Supabase Free includes 1 GB file storage and 5 GB uncached plus 5 GB cached egress; projects may pause after one inactive week. Netlify Free provides 300 monthly credits with a hard limit. Avoid repeated full backups, frequent rebuilds and large image reloads. No service is guaranteed available once quotas are exhausted. Read current provider dashboards before the January demo; quotas/plans can change.

References: [Firestore quota/billing](https://firebase.google.com/docs/firestore/pricing), [Supabase limits](https://supabase.com/pricing), [Netlify credit plans](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/).
