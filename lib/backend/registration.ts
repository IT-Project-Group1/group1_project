import { timingSafeEqual } from "node:crypto";
import { getAdminServices, AccessError } from "./admin";
import { getSetupInvitations } from "@/lib/config/server";
import { roleForEmail, validName, normaliseEmail } from "@/lib/account/policy";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { AccountRole } from "@/lib/account/provider";

const sameToken = (a: string, b: string) => Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function synchroniseClaims(uid: string) {
  const { db, auth } = getAdminServices(); const ref = db.doc(`givingAccounts/${uid}`), snapshot = await ref.get(), profile = snapshot.data();
  if (!profile || !["organiser", "participant", "applicant"].includes(String(profile.role))) throw new AccessError("account-required", 403);
  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...user.customClaims, role: "authenticated", app_role: profile.disabled ? "applicant" : profile.role });
  await ref.update({ claimsPending: false });
}
export async function registerAccount(identity: DecodedIdToken, input: Record<string, unknown>, now = Date.now()) {
  const email = normaliseEmail(identity.email ?? ""), desired = roleForEmail(email);
  if (!desired || !validName(input.firstName) || !validName(input.lastName) || input.consent !== true) throw new AccessError("invalid-registration");
  const { db } = getAdminServices();
  const accountRef = db.doc(`givingAccounts/${identity.uid}`), setupRef = db.doc("givingOrganiserSetup/state"), workspace = db.doc("givingRounds/university");
  const invitations = getSetupInvitations();
  await db.runTransaction(async tx => {
    const account = await tx.get(accountRef);
    if (account.exists) return;
    const [setup, organisers, round] = await Promise.all([tx.get(setupRef), tx.get(db.collection("givingAccounts").where("role", "==", "organiser")), tx.get(workspace)]);
    const active = organisers.docs.filter(row => !row.data().disabled);
    const state = setup.data() ?? { closed: active.length > 0, usedEmails: [], initialCount: active.length > 0 ? 2 : 0 };
    const firstName = String(input.firstName).trim(), lastName = String(input.lastName).trim();
    let role: AccountRole = desired;
    if (desired === "organiser") {
      const used = Array.isArray(state.usedEmails) ? state.usedEmails as string[] : [];
      if (!state.closed) {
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
    tx.set(accountRef, { role, firstName, lastName, registrationVersion: 1, claimsPending: true, createdAt: now });
    if (!round.exists) tx.set(workspace, { createdByUid: identity.uid, phase: "proposals", budgetCents: 10000000 });
  });
  await synchroniseClaims(identity.uid);
  const profile = (await accountRef.get()).data()!;
  return { id: identity.uid, email, firstName: profile.firstName as string, lastName: profile.lastName as string, role: profile.role as "participant" | "organiser" | "applicant" };
}
