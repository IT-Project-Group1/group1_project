import { randomUUID } from "node:crypto";
import { FieldValue, type DocumentReference } from "firebase-admin/firestore";
import { AccessError, getAdminServices } from "@/lib/backend/admin";
import { getServerEnvironment } from "@/lib/config/server";
import { storageAdmin } from "@/lib/storage/server";
import { accountControl, anonymousId, controlPath, digest, equalDigest, identityKey, protectedOwners, recoveryControl, secret } from "./control";
import { CONFIRM_DELETE, CONFIRM_RESET } from "./policy";

const missingUser = (error: unknown) => !!error && typeof error === "object" && "code" in error && error.code === "auth/user-not-found";
async function erase(refs: DocumentReference[]) {
  const { db } = getAdminServices();
  for (let i = 0; i < refs.length; i += 200) { const batch = db.batch(); refs.slice(i, i + 200).forEach(ref => batch.delete(ref)); await batch.commit(); }
}
export async function accountPreview(uid: string) {
  const { auth, db } = getAdminServices();
  let email = "";
  try { email = (await auth.getUser(uid)).email ?? ""; } catch (error) { if (!missingUser(error)) throw error; }
  const [profile, requests, notifications, proposals, grants] = await Promise.all([
    db.doc(`givingAccounts/${uid}`).get(), db.doc(`givingOrganiserRequests/${uid}`).get(), db.collection(`givingNotifications/${uid}/items`).get(), db.collection("givingProposals").where("creatorUid", "==", uid).get(), db.collection("givingUploadGrants").where("ownerUid", "==", uid).get(),
  ]);
  return { uid, email, profile: profile.exists, applications: Number(requests.exists), notifications: notifications.size, proposalsRetained: proposals.size, pendingUploadsRevoked: grants.size };
}
export async function resetPreview() {
  const { auth, db } = getAdminServices(), ids = new Set<string>(); let page: string | undefined;
  do { const result = await auth.listUsers(1000, page); result.users.forEach(user => ids.add(user.uid)); page = result.pageToken; } while (page);
  (await db.collection("givingAccounts").get()).docs.forEach(row => ids.add(row.id));
  (await db.collection("givingOrganiserRequests").get()).docs.forEach(row => ids.add(row.id));
  (await db.collection("givingNotifications").listDocuments()).forEach(row => ids.add(row.id));
  const uids = [...ids].sort();
  return { accounts: await Promise.all(uids.map(accountPreview)), fingerprint: digest(JSON.stringify(uids)), uids };
}
export async function beginDeletion(uid: string, confirmation: unknown, actor: string, ownerKey?: unknown, resetJob?: string) {
  if (confirmation !== CONFIRM_DELETE) throw new AccessError("confirmation-required");
  // The HTTP route requires a verified recent identity for self-deletion.
  // Administrative deletion and offline resets retain owner protection.
  if (uid !== actor && (await protectedOwners()).includes(uid)) await recoveryControl(ownerKey);
  await accountControl();
  const { db } = getAdminServices(), ref = db.collection("givingAccountJobs").doc(), receipt = secret();
  const preview = await accountPreview(uid), hash = preview.email ? await identityKey(preview.email) : "";
  const anonymised = await anonymousId(uid);
  await db.runTransaction(async tx => {
    const ctrl = db.doc(controlPath), [control, existing, target] = await Promise.all([tx.get(ctrl), tx.get(db.collection("givingAccountJobs").where("uid", "==", uid).where("complete", "==", false)), tx.get(db.doc(`givingAccounts/${uid}`))]);
    if (existing.size) throw new AccessError("deletion-already-started", 409);
    if (Number(target.data()?.lifecycleLeaseUntil ?? 0) > Date.now()) throw new AccessError("job-busy", 409);
    if (control.data()?.resetInProgress && !resetJob) throw new AccessError("reset-in-progress", 409);
    tx.create(ref, { uid, targetHash: digest(uid), actor, identityHash: hash, anonymised, receiptHash: digest(receipt), phase: "block", complete: false, createdAt: Date.now(), ...(resetJob ? { resetJob } : {}) });
    tx.set(db.doc(`givingAccounts/${uid}`), { disabled: true, deletionPending: true, claimsPending: true }, { merge: true });
    tx.update(ctrl, { revision: Number(control.data()?.revision ?? 0) + 1 });
    tx.create(db.collection("givingAccountAudit").doc(), { actor: actor === uid ? anonymised : actor, target: anonymised, action: "deletion-authorised", at: Date.now() });
  });
  return { jobId: ref.id, receipt };
}
export async function continueDeletion(id: string, receipt?: unknown, owner = false) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new AccessError("invalid-id");
  const { db, auth } = getAdminServices(), ref = db.doc(`givingAccountJobs/${id}`), lease = randomUUID();
  const job = await db.runTransaction(async tx => {
    const row = await tx.get(ref), data = row.data();
    if (!data || (!owner && (typeof receipt !== "string" || !equalDigest(digest(receipt), String(data.receiptHash))))) throw new AccessError("job-denied", 403);
    if (data.complete) return data;
    if (Number(data.leaseUntil ?? 0) > Date.now()) throw new AccessError("job-busy", 409);
    tx.update(ref, { lease, leaseUntil: Date.now() + 120000 }); return data;
  });
  if (job.complete) return { complete: true, phase: "complete" };
  const uid = String(job.uid), anonymised = String(job.anonymised);
  try {
    if (job.phase === "block") {
      try { await auth.updateUser(uid, { disabled: true }); await auth.revokeRefreshTokens(uid); } catch (error) { if (!missingUser(error)) throw error; }
      // Old Supabase JWTs cannot use previously reserved upload grants after this step.
      if (getServerEnvironment().mode === "online-test") { const { error } = await storageAdmin().from("upload_grants").delete().eq("owner_uid", uid); if (error) throw new AccessError("storage-unavailable", 503); }
      await ref.update({ phase: "history" });
    } else if (job.phase === "history") {
      // A server-only HMAC marker survives deletion, preventing another ballot after re-registration.
      const rounds = await db.collection("givingVotingRounds").get();
      for (const round of rounds.docs) {
        const ballot = await round.ref.collection("ballots").doc(uid).get();
        if (ballot.exists) {
          const batch = db.batch();
          batch.set(round.ref.collection("ballots").doc(anonymised), ballot.data()!);
          batch.delete(ballot.ref);
          if (job.identityHash) batch.set(db.doc(`givingVoteLedger/${round.id}/identities/${job.identityHash}`), { ballotId: anonymised });
          await batch.commit();
        }
      }
      for (const name of ["givingProposals", "givingProposalEvidence", "givingRounds", "givingVotingRounds", "givingRoundSchedules", "givingPublicProposals", "givingPublicRounds", "givingPublicSettings"]) {
        const rows = await db.collection(name).where("creatorUid", "==", uid).get();
        for (const row of rows.docs) await row.ref.update({ creatorUid: anonymised });
        const created = await db.collection(name).where("createdByUid", "==", uid).get();
        for (const row of created.docs) await row.ref.update({ createdByUid: anonymised });
      }
      const quotas = await db.collection("givingAccountQuotas").where("lastAccountUid", "==", uid).get();
      for (const row of quotas.docs) await row.ref.update({ lastAccountUid: anonymised });
      const evidence = await db.collection("givingProposalEvidence").where("creatorUid", "==", anonymised).get();
      for (const row of evidence.docs) if (row.data().file?.name) await row.ref.update({ "file.name": "supporting-document" });
      await ref.update({ phase: "personal" });
    } else if (job.phase === "personal") {
      const own = await db.collection(`givingNotifications/${uid}/items`).get(); await erase(own.docs.map(row => row.ref));
      const notifications = await db.collectionGroup("items").where("requestUid", "==", uid).get(); await erase(notifications.docs.map(row => row.ref));
      const grants = await db.collection("givingUploadGrants").where("ownerUid", "==", uid).get(); await erase(grants.docs.map(row => row.ref));
      for (const name of ["givingEvidenceUploads", "givingProposalImages"]) {
        const claims = await db.collection(name).where("ownerUid", "==", uid).get(); await erase(claims.docs.map(row => row.ref));
      }
      const invitations = await db.collection("givingAccountInvitations").get();
      for (const invite of invitations.docs) if (job.identityHash && invite.data().email && await identityKey(String(invite.data().email)) === job.identityHash) await invite.ref.delete();
      const setup = db.doc("givingOrganiserSetup/state"), setupData = (await setup.get()).data();
      if (Array.isArray(setupData?.usedEmails)) {
        const removed: string[] = [];
        for (const email of setupData.usedEmails as string[]) if (job.identityHash && await identityKey(email) === job.identityHash) removed.push(email);
        if (removed.length) await setup.update({ usedEmails: FieldValue.arrayRemove(...removed) });
      }
      const otherRequests = await db.collection("givingOrganiserRequests").where("decidedByUid", "==", uid).get();
      for (const row of otherRequests.docs) await row.ref.update({ decidedByUid: anonymised });
      // Remove transient counters and old approval audit records containing the account identifier.
      const limits = await db.collection("givingRateLimits").get(); await erase(limits.docs.filter(row => row.id.includes(uid)).map(row => row.ref));
      for (const collection of ["givingOrganiserAudit", "givingAccountAudit"]) {
        const rows = await db.collection(collection).get();
        for (const row of rows.docs) {
          const update: Record<string, unknown> = {};
          for (const key of ["actor", "target", "applicantUid", "decidedByUid"]) if (row.data()[key] === uid) update[key] = anonymised;
          if (Object.keys(update).length) await row.ref.update(update);
        }
      }
      await erase([db.doc(`givingAccounts/${uid}`), db.doc(`givingOrganiserRequests/${uid}`), db.doc(`givingNotifications/${uid}`)]);
      await ref.update({ phase: "auth" });
    } else if (job.phase === "auth") {
      try { await auth.deleteUser(uid); } catch (error) { if (!missingUser(error)) throw error; }
      const batch = db.batch();
      batch.update(db.doc(controlPath), { ownerUids: FieldValue.arrayRemove(uid) });
      // Keep only an anonymous completion receipt, not the deleted user's identifier.
      batch.update(ref, { complete: true, phase: "complete", uid: anonymised, actor: anonymised, identityHash: FieldValue.delete(), completedAt: Date.now() });
      await batch.commit();
    }
    const result = (await ref.get()).data()!;
    return { complete: !!result.complete, phase: String(result.phase) };
  } finally {
    await db.runTransaction(async tx => { const row = await tx.get(ref); if (row.data()?.lease === lease) tx.update(ref, { leaseUntil: 0, lease: FieldValue.delete() }); });
  }
}
export async function beginReset(key: unknown, confirmation: unknown, fingerprint: unknown) {
  await recoveryControl(key);
  if (confirmation !== CONFIRM_RESET) throw new AccessError("confirmation-required");
  const preview = await resetPreview();
  if (preview.fingerprint !== fingerprint) throw new AccessError("preview-changed", 409);
  const { db } = getAdminServices(), id = randomUUID();
  await db.runTransaction(async tx => {
    const ref = db.doc(controlPath), control = (await tx.get(ref)).data()!;
    if (control.resetInProgress) throw new AccessError("reset-in-progress", 409);
    tx.create(db.doc(`givingAccountResets/${id}`), { uids: preview.uids, completed: [], complete: false, createdAt: Date.now() });
    tx.update(ref, { resetInProgress: id, lifecycleEnabled: true, revision: Number(control.revision) + 1 });
    tx.set(db.doc("givingOrganiserSetup/state"), { closed: true, initialCount: 2, usedEmails: [] });
  });
  return { resetId: id };
}
export async function continueReset(key: unknown, id: string) {
  await recoveryControl(key);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new AccessError("invalid-id");
  const { db } = getAdminServices(), ref = db.doc(`givingAccountResets/${id}`), lease = randomUUID();
  const row = await db.runTransaction(async tx => {
    const snapshot = await tx.get(ref), data = snapshot.data();
    if (!data) throw new AccessError("reset-not-found", 404);
    if (data.complete) return data;
    if (Number(data.leaseUntil ?? 0) > Date.now()) throw new AccessError("job-busy", 409);
    tx.update(ref, { lease, leaseUntil: Date.now() + 120000 }); return data;
  });
  if (row.complete) return { complete: true };
  try {
  const remaining = (row.uids as string[]).filter(uid => !(row.completed as string[]).includes(uid));
  const uid = remaining[0];
  if (uid) {
    const jobs = await db.collection("givingAccountJobs").where("resetJob", "==", id).where("targetHash", "==", digest(uid)).get();
    let jobId = jobs.docs[0]?.id;
    if (!jobId) {
      const existing = await db.collection("givingAccountJobs").where("uid", "==", uid).where("complete", "==", false).get();
      if (existing.size) { jobId = existing.docs[0].id; await existing.docs[0].ref.update({ resetJob: id }); }
      else jobId = (await beginDeletion(uid, CONFIRM_DELETE, "offline-owner", key, id)).jobId;
    }
    if ((await continueDeletion(jobId, undefined, true)).complete) await ref.update({ completed: FieldValue.arrayUnion(uid) });
    return { complete: false, remaining: remaining.length };
  }
  const invites = await db.collection("givingAccountInvitations").get(); await erase(invites.docs.map(row => row.ref));
  await db.runTransaction(async tx => {
    const controlRef = db.doc(controlPath), [current, control] = await Promise.all([tx.get(ref), tx.get(controlRef)]);
    if (current.data()?.complete) return;
    if (current.data()?.lease !== lease || control.data()?.resetInProgress !== id) throw new AccessError("job-busy", 409);
    tx.update(ref, { complete: true, uids: FieldValue.delete(), completed: FieldValue.delete(), completedAt: Date.now() });
    tx.update(controlRef, { resetInProgress: FieldValue.delete(), ownerUids: [], revision: FieldValue.increment(1) });
    tx.create(db.collection("givingAccountAudit").doc(), { actor: "offline-owner", target: "previewed-accounts", action: "account-reset-complete", at: Date.now() });
  });
  return { complete: true };
  } finally {
    await db.runTransaction(async tx => { const current = await tx.get(ref); if (current.data()?.lease === lease) tx.update(ref, { leaseUntil: 0, lease: FieldValue.delete() }); });
  }
}
