import { randomUUID } from "node:crypto";
import { AccessError, getAdminServices } from "./admin";
import { protectedOwners, controlPath } from "@/features/account-lifecycle/control";
import { synchroniseClaims } from "./registration";
import { validDocumentId } from "./proposal-access";
import { roleForEmail } from "@/lib/account/policy";
/** Host-owner allowlist only; organiser status never authorises recovery. */
export async function recoverOrganiser(actorUid: string, targetUid: string, action: unknown) {
  const owners = await protectedOwners();
  if (!owners.includes(actorUid)) throw new AccessError("owner-required", 403);
  if (owners.includes(targetUid) && targetUid !== actorUid) throw new AccessError("protected-account", 403);
  validDocumentId(targetUid);
  if (action !== "activate" && action !== "remove") throw new AccessError("invalid-request");
  const { db, auth } = getAdminServices(), targetUser = await auth.getUser(targetUid);
  if (roleForEmail(targetUser.email ?? "") !== "organiser" || (action === "activate" && targetUser.disabled)) throw new AccessError("ineligible-account", 403);
  await db.runTransaction(async tx => {
    const ref = db.doc(`givingAccounts/${targetUid}`), setupRef = db.doc("givingOrganiserSetup/state");
    const controlRef = db.doc(controlPath);
    const [target, organisers, setup, control] = await Promise.all([tx.get(ref), tx.get(db.collection("givingAccounts").where("role", "==", "organiser")), tx.get(setupRef), tx.get(controlRef)]);
    if (control.data()?.resetInProgress || target.data()?.deletionPending) throw new AccessError("account-unavailable", 409);
    tx.set(controlRef, { revision: Number(control.data()?.revision ?? 0) + 1 }, { merge: true });
    if (!target.exists) throw new AccessError("account-required", 404);
    const active = organisers.docs.filter(row => !row.data().disabled && row.id !== targetUid);
    if (action === "activate" && active.length >= 3) throw new AccessError("capacity-reached", 409);
    tx.update(ref, { role: action === "activate" ? "organiser" : "applicant", disabled: action === "remove", claimsPending: true });
    tx.set(setupRef, { ...setup.data(), closed: true, decisionRevision: Number(setup.data()?.decisionRevision ?? 0) + 1, updatedAt: Date.now() });
    tx.create(db.doc(`givingOrganiserAudit/${randomUUID()}`), { applicantUid: targetUid, decidedByUid: actorUid, decision: `owner-${action}`, decidedAt: Date.now() });
    if (action === "activate") tx.set(db.doc(`givingOrganiserRequests/${targetUid}`), { status: "approved", decidedByUid: actorUid, decidedAt: Date.now() }, { merge: true });
  });
  await synchroniseClaims(targetUid);
  await auth.revokeRefreshTokens(targetUid);
}
