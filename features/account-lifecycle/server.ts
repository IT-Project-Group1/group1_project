import { randomUUID } from "node:crypto";
import type { DecodedIdToken, UserRecord } from "firebase-admin/auth";
import { AccessError, getAdminServices, trustedAccount } from "@/lib/backend/admin";
import { synchroniseClaims } from "@/lib/backend/registration";
import { decideRequest } from "@/features/organiser-approval/server";
import { validDocumentId } from "@/lib/backend/proposal-access";
import { accountControl, controlPath, digest, protectedOwners, recoveryControl, requireOwner, requireRecent, secret } from "./control";
import { eligibleInvitationEmail, permittedAdministrativeAction } from "./policy";
import { getServerEnvironment } from "@/lib/config/server";
import { storageAdmin } from "@/lib/storage/server";

export async function audit(actor: string, target: string, action: string) {
  await getAdminServices().db.collection("givingAccountAudit").add({ actor, target, action, at: Date.now() });
}
export async function listAccounts(token: string | null) {
  const { identity } = await trustedAccount(token, true), { auth, db } = getAdminServices();
  const [profiles, owners, control, jobs, events] = await Promise.all([db.collection("givingAccounts").get(), protectedOwners(), db.doc(controlPath).get(), db.collection("givingAccountJobs").where("complete", "==", false).limit(50).get(), db.collection("givingAccountAudit").orderBy("at", "desc").limit(30).get()]);
  const users: UserRecord[] = []; let page: string | undefined;
  do { const result = await auth.listUsers(1000, page); users.push(...result.users); page = result.pageToken; } while (page);
  const byId = new Map(profiles.docs.map(row => [row.id, row.data()]));
  const requests = await db.collection("givingOrganiserRequests").get();
  const orphans = profiles.docs.filter(row => !users.some(user => user.uid === row.id)).map(row => ({ uid: row.id, email: "", firstName: String(row.data().firstName ?? ""), lastName: String(row.data().lastName ?? ""), role: String(row.data().role ?? "unregistered"), disabled: true, pending: !!row.data().claimsPending, protected: owners.includes(row.id), application: null }));
  const registered = users.map(user => ({ uid: user.uid, email: user.email ?? "", firstName: byId.get(user.uid)?.firstName ?? "", lastName: byId.get(user.uid)?.lastName ?? "", role: String(byId.get(user.uid)?.role ?? "unregistered"), disabled: user.disabled || !!byId.get(user.uid)?.disabled, pending: !!byId.get(user.uid)?.claimsPending, protected: owners.includes(user.uid), application: requests.docs.find(row => row.id === user.uid)?.data().status ?? null }));
  const activeOrganisers = profiles.docs.filter(row => row.data().role === "organiser" && !row.data().disabled).length;
  return { owner: owners.includes(identity.uid), recoveryReady: !!control.data()?.recoveryHash,
    counts: { total: registered.length, students: registered.filter(user => user.role === "participant").length, organisers: registered.filter(user => user.role === "organiser").length, activeOrganisers, availableOrganiserSlots: Math.max(0, 3 - activeOrganisers) },
    // The overview exposes student totals only, never student identities or presence.
    users: [...registered, ...orphans].filter(user => user.role === "organiser" || user.role === "applicant"),
    jobs: jobs.docs.map(row => ({ id: row.id, phase: row.data().phase })),
    audit: events.docs.map(row => ({ id: row.id, action: String(row.data().action), at: Number(row.data().at) })) };
}
export async function createInvitation(email: unknown, actor: string, ownerBootstrap = false) {
  if (!eligibleInvitationEmail(email)) throw new AccessError("invalid-invitation-email");
  await accountControl();
  const { db } = getAdminServices(), token = secret(), expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  await db.runTransaction(async tx => {
    const ref = db.doc(controlPath), control = (await tx.get(ref)).data()!;
    if (control.resetInProgress) throw new AccessError("reset-in-progress", 409);
    tx.create(db.doc(`givingAccountInvitations/${digest(token)}`), { email: email.toLowerCase(), expiresAt, consumed: false, ownerBootstrap, createdBy: actor, createdAt: Date.now() });
    tx.set(db.doc("givingOrganiserSetup/state"), { closed: true, initialCount: 2 }, { merge: true });
    tx.update(ref, { lifecycleEnabled: true, revision: Number(control.revision) + 1 });
  });
  await audit(actor, "invitation", ownerBootstrap ? "owner-invitation" : "organiser-invitation");
  return { token, email: email.toLowerCase(), expiresAt };
}
export async function enableRecovery(identity: DecodedIdToken) {
  await requireOwner(identity); await accountControl();
  const key = secret(), { db } = getAdminServices();
  await db.runTransaction(async tx => {
    const ref = db.doc(controlPath), control = (await tx.get(ref)).data()!;
    if (control.resetInProgress) throw new AccessError("reset-in-progress", 409);
    tx.update(ref, { recoveryHash: digest(key), lifecycleEnabled: true, revision: Number(control.revision) + 1 });
    tx.set(db.doc("givingOrganiserSetup/state"), { closed: true, initialCount: 2 }, { merge: true });
  });
  await audit(identity.uid, identity.uid, "recovery-key-rotated");
  return { key };
}
export async function manageAccount(identity: DecodedIdToken, target: string, action: string) {
  requireRecent(identity); validDocumentId(target);
  const { db, auth } = getAdminServices(), owners = await protectedOwners(), owner = owners.includes(identity.uid);
  if (!permittedAdministrativeAction(owner, owners.includes(target), target === identity.uid, action)) throw new AccessError("protected-account", 403);
  if (action === "approve" || action === "reject") {
    await decideRequest(identity.uid, target, action === "approve" ? "approved" : "rejected");
    await audit(identity.uid, target, action); return { ok: true };
  }
  if (action === "password-link") {
    const user = await auth.getUser(target);
    if (!user.email) throw new AccessError("account-required", 404);
    const link = await auth.generatePasswordResetLink(user.email);
    await audit(identity.uid, target, "password-reset-link-issued");
    return { link };
  }
  if (!["suspend", "reactivate", "demote", "retry"].includes(action)) throw new AccessError("invalid-action");
  const targetUser = await auth.getUser(target);
  const operation = randomUUID();
  await accountControl();
  await db.runTransaction(async tx => {
    const ref = db.doc(`givingAccounts/${target}`), ctrl = db.doc(controlPath);
    const [row, control, organisers, actor] = await Promise.all([tx.get(ref), tx.get(ctrl), tx.get(db.collection("givingAccounts").where("role", "==", "organiser")), tx.get(db.doc(`givingAccounts/${identity.uid}`))]);
    if (!actor.exists || actor.data()?.role !== "organiser" || actor.data()?.disabled || actor.data()?.claimsPending) throw new AccessError("organiser-required", 403);
    if (!row.exists || row.data()?.deletionPending) throw new AccessError("account-required", 404);
    if (control.data()?.resetInProgress) throw new AccessError("reset-in-progress", 409);
    const profile = row.data()!, disabled = action === "suspend" ? true : action === "reactivate" ? false : !!profile.disabled;
    if (Number(profile.lifecycleLeaseUntil ?? 0) > Date.now() || profile.claimsPending && action !== "retry") throw new AccessError("job-busy", 409);
    const role = action === "demote" ? "applicant" : profile.role;
    if (role === "organiser" && !disabled && organisers.docs.filter(value => value.id !== target && !value.data().disabled).length >= 3) throw new AccessError("capacity-reached", 409);
    tx.update(ref, { disabled, role, claimsPending: true, lifecycleOperation: operation, lifecycleLeaseUntil: Date.now() + 120000 });
    if (action === "demote") tx.set(db.doc(`givingOrganiserRequests/${target}`), { uid: target, email: targetUser.email ?? "", firstName: profile.firstName, lastName: profile.lastName, status: "pending", createdAt: Date.now() });
    tx.update(ctrl, { revision: Number(control.data()?.revision ?? 0) + 1 });
    tx.set(db.collection("givingAccountAudit").doc(), { actor: identity.uid, target, action, at: Date.now() });
  });
  // The pending profile blocks access if Auth is temporarily unavailable. Retry is idempotent.
  const targetRef = db.doc(`givingAccounts/${target}`);
  try {
    const profile = (await targetRef.get()).data()!;
    if (getServerEnvironment().mode === "online-test") {
      const { error } = await storageAdmin().from("upload_grants").delete().eq("owner_uid", target);
      if (error) throw new AccessError("storage-unavailable", 503);
    }
    await auth.updateUser(target, { disabled: !!profile.disabled });
    await auth.revokeRefreshTokens(target);
    await synchroniseClaims(target);
  } finally {
    await db.runTransaction(async tx => { const row = await tx.get(targetRef); if (row.data()?.lifecycleOperation === operation) tx.update(targetRef, { lifecycleLeaseUntil: 0 }); });
  }
  return { ok: true };
}
export async function revokeOwnSessions(identity: DecodedIdToken) {
  requireRecent(identity); await getAdminServices().auth.revokeRefreshTokens(identity.uid); return { ok: true };
}
export async function offlineInvitation(key: unknown, email: unknown) {
  await recoveryControl(key);
  return createInvitation(email, "offline-owner", true);
}
