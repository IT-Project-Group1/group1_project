import { createHash, randomBytes } from "node:crypto";

/** CLI-only capability: the caller must already hold administrative Firestore credentials.
 * @param {import('firebase-admin/firestore').Firestore} db
 * @param {string} email
 */
export async function createAdministrativeInvitation(db, email) {
  if (!/^[a-z0-9._%+-]+@organisors\.uibk\.ac\.at$/i.test(email) || email.length > 254) throw new Error("invalid-invitation-email");
  const token = randomBytes(32).toString("base64url"), now = Date.now(), expiresAt = now + 24 * 60 * 60 * 1000;
  const id = createHash("sha256").update(token).digest("hex"), normalised = email.toLowerCase();
  await db.runTransaction(async tx => {
    const ref = db.doc("givingAccountControl/state");
    const [control, organisers] = await Promise.all([tx.get(ref), tx.get(db.collection("givingAccounts").where("role", "==", "organiser"))]);
    if (control.data()?.resetInProgress) throw new Error("reset-in-progress");
    if (organisers.docs.filter(row => !row.data().disabled).length >= 3) throw new Error("capacity-reached");
    tx.create(db.doc(`givingAccountInvitations/${id}`), { email: normalised, expiresAt, consumed: false, ownerBootstrap: true, createdBy: "offline-administrator", createdAt: now });
    tx.set(ref, { lifecycleEnabled: true, revision: Number(control.data()?.revision ?? 0) + 1 }, { merge: true });
    tx.set(db.doc("givingOrganiserSetup/state"), { closed: true, initialCount: 2 }, { merge: true });
    tx.create(db.collection("givingAccountAudit").doc(), { actor: "offline-administrator", target: id, action: "owner-recovery-invitation", at: now });
  });
  return { email: normalised, token, expiresAt };
}
