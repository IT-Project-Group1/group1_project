import type { RegistrationTrace } from "./registration-diagnostic";
import { timingSafeEqual } from "node:crypto";
import { getAdminServices, AccessError } from "./admin";
import { getSetupInvitations } from "@/lib/config/server";
import { roleForEmail, validName, normaliseEmail } from "@/lib/account/policy";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { AccountRole } from "@/lib/account/provider";
import { controlPath, digest } from "@/features/account-lifecycle/control";

const sameToken = (a: string, b: string) => Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function synchroniseClaims(uid: string, trace: RegistrationTrace = () => {}) {
  trace("claims-profile-read");
  const { db, auth } = getAdminServices(); const ref = db.doc(`givingAccounts/${uid}`), snapshot = await ref.get(), profile = snapshot.data();
  if (!profile || profile.deletionPending || !["organiser", "participant", "applicant"].includes(String(profile.role))) throw new AccessError("account-required", 403);
  trace("claims-reset-state-read");
  if ((await db.doc(controlPath).get()).data()?.resetInProgress) throw new AccessError("reset-in-progress", 409);
  trace("claims-auth-user-read");
  const user = await auth.getUser(uid);
  trace("claims-auth-write");
  await auth.setCustomUserClaims(uid, { ...user.customClaims, role: "authenticated", app_role: profile.disabled ? "applicant" : profile.role });
  trace("claims-profile-update");
  await ref.update({ claimsPending: false });
}
export async function registerAccount(identity: DecodedIdToken, input: Record<string, unknown>, now = Date.now(), trace: RegistrationTrace = () => {}) {
  trace("validate-registration");
  const email = normaliseEmail(identity.email ?? ""), desired = roleForEmail(email);
  if (!desired || !validName(input.firstName) || !validName(input.lastName) || input.consent !== true) throw new AccessError("invalid-registration");
  trace("initialise-admin-services");
  const { db } = getAdminServices();
  const accountRef = db.doc(`givingAccounts/${identity.uid}`), setupRef = db.doc("givingOrganiserSetup/state"), workspace = db.doc("givingRounds/university");
  trace("parse-setup-invitations");
  const invitations = getSetupInvitations();
  trace("begin-registration-transaction");
  await db.runTransaction(async tx => {
    trace("transaction-account-control-reads");
    const controlRef = db.doc(controlPath), [account, control] = await Promise.all([tx.get(accountRef), tx.get(db.doc(controlPath))]);
    if (control.data()?.resetInProgress) throw new AccessError("reset-in-progress", 409);
    if (account.exists) return;
    const invitationToken = typeof input.setupInvitation === "string" ? input.setupInvitation : "";
    trace("transaction-context-reads");
    const [setup, organisers, round, invitation] = await Promise.all([tx.get(setupRef), tx.get(db.collection("givingAccounts").where("role", "==", "organiser")), tx.get(workspace), tx.get(db.doc(`givingAccountInvitations/${digest(invitationToken)}`))]);
    trace("transaction-plan-writes");
    const active = organisers.docs.filter(row => !row.data().disabled);
    const state = setup.data() ?? { closed: active.length > 0, usedEmails: [], initialCount: active.length > 0 ? 2 : 0 };
    const firstName = String(input.firstName).trim(), lastName = String(input.lastName).trim();
    let role: AccountRole = desired;
    if (desired === "organiser") {
      const used = Array.isArray(state.usedEmails) ? state.usedEmails as string[] : [];
      const reusable = invitation.data();
      if (invitationToken && reusable) {
        if (reusable.consumed || reusable.email !== email || Number(reusable.expiresAt) <= now || active.length >= 3) throw new AccessError("invalid-invitation", 403);
        tx.update(invitation.ref, { consumed: true, consumedAt: now });
        if (reusable.ownerBootstrap) tx.set(controlRef, { ownerUids: [...new Set([...(control.data()?.ownerUids ?? []), identity.uid])] }, { merge: true });
      } else if (invitationToken && control.data()?.lifecycleEnabled) throw new AccessError("invalid-invitation", 403);
      else if (!state.closed && !control.data()?.lifecycleEnabled) {
        const token = typeof input.setupInvitation === "string" ? input.setupInvitation : "";
        if (invitations.length !== 2 || !invitations.some(invite => normaliseEmail(invite.email) === email && sameToken(invite.token, token)) || used.includes(email) || active.length >= 2) throw new AccessError("setup-invitation-required", 403);
        const initialCount = Number(state.initialCount ?? 0) + 1;
        tx.set(setupRef, { closed: initialCount >= 2, initialCount, usedEmails: [...used, email], updatedAt: now });
      } else {
        role = "applicant";
        tx.set(db.doc(`givingOrganiserRequests/${identity.uid}`), { uid: identity.uid, email, firstName, lastName, status: "pending", createdAt: now });
        for (const organiser of active) tx.set(db.doc(`givingNotifications/${organiser.id}/items/${identity.uid}`), { requestUid: identity.uid, read: false, status: "pending", createdAt: now });
        if (!setup.exists) tx.set(setupRef, { ...state, updatedAt: now });
      }
    }
    tx.set(controlRef, { revision: Number(control.data()?.revision ?? 0) + 1 }, { merge: true });
    tx.set(accountRef, { role, firstName, lastName, registrationVersion: 1, claimsPending: true, createdAt: now });
    if (!round.exists) tx.set(workspace, { createdByUid: identity.uid, phase: "proposals", budgetCents: 10000000 });
    trace("commit-registration-transaction");
  });
  await synchroniseClaims(identity.uid, trace);
  trace("read-registered-profile");
  const profile = (await accountRef.get()).data()!;
  return { id: identity.uid, email, firstName: profile.firstName as string, lastName: profile.lastName as string, role: profile.role as "participant" | "organiser" | "applicant" };
}
