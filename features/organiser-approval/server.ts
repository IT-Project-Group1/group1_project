import { getAdminServices, AccessError } from "@/lib/backend/admin";
import { synchroniseClaims } from "@/lib/backend/registration";
import { decisionError } from "./logic";
import { controlPath } from "@/features/account-lifecycle/control";

export async function decideRequest(actorUid: string, applicantUid: string, decision: string, now = Date.now()) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(applicantUid)) throw new AccessError("invalid-id");
  const { db } = getAdminServices();
  await db.runTransaction(async tx => {
    const requestRef = db.doc(`givingOrganiserRequests/${applicantUid}`), setupRef = db.doc("givingOrganiserSetup/state");
    const controlRef = db.doc(controlPath);
    const [request, actor, setup, organisers, control, applicant] = await Promise.all([tx.get(requestRef), tx.get(db.doc(`givingAccounts/${actorUid}`)), tx.get(setupRef), tx.get(db.collection("givingAccounts").where("role", "==", "organiser")), tx.get(controlRef), tx.get(db.doc(`givingAccounts/${applicantUid}`))]);
    if (control.data()?.resetInProgress || applicant.data()?.deletionPending || applicant.data()?.disabled) throw new AccessError("account-unavailable", 409);
    if (!request.exists) throw new AccessError("request-not-found", 404);
    const data = request.data()!, profile = actor.data();
    const error = decisionError({ actor: actorUid, applicant: applicantUid, organiser: profile?.role === "organiser" && !profile.disabled && !profile.claimsPending, status: data.status as "pending" | "approved" | "rejected", decision, activeCount: organisers.docs.filter(row => !row.data().disabled).length });
    if (error) throw new AccessError(error, error === "organiser-required" ? 403 : 409);
    tx.update(requestRef, { status: decision, decidedByUid: actorUid, decidedAt: now });
    tx.set(controlRef, { revision: Number(control.data()?.revision ?? 0) + 1 }, { merge: true });
    tx.set(setupRef, { ...setup.data(), closed: true, decisionRevision: Number(setup.data()?.decisionRevision ?? 0) + 1, updatedAt: now });
    if (decision === "approved") tx.update(db.doc(`givingAccounts/${applicantUid}`), { role: "organiser", disabled: false, claimsPending: true });
    for (const organiser of organisers.docs) tx.set(db.doc(`givingNotifications/${organiser.id}/items/${applicantUid}`), { status: decision, decidedAt: now }, { merge: true });
    tx.set(db.doc(`givingOrganiserAudit/${applicantUid}`), { applicantUid, decidedByUid: actorUid, decision, decidedAt: now });
  });
  if (decision === "approved") await synchroniseClaims(applicantUid);
}
