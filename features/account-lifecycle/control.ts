import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getAdminServices, AccessError } from "@/lib/backend/admin";
import { getRecoveryUids, getLocalRecoveryHash } from "@/lib/config/server";
import { recentAuthentication } from "./policy";
import type { DecodedIdToken } from "firebase-admin/auth";

export const controlPath = "givingAccountControl/state";
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
export const secret = () => randomBytes(32).toString("base64url");
export function equalDigest(a: string, b: string) {
  return /^[a-f0-9]{64}$/.test(a) && /^[a-f0-9]{64}$/.test(b) && timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}
export async function accountControl() {
  const { db } = getAdminServices(), ref = db.doc(controlPath);
  await db.runTransaction(async tx => {
    const row = await tx.get(ref);
    if (!row.data()?.identitySalt) tx.set(ref, { revision: Number(row.data()?.revision ?? 0), identitySalt: secret(), ownerUids: row.data()?.ownerUids ?? [], lifecycleEnabled: !!row.data()?.lifecycleEnabled, ...(!row.data()?.recoveryHash && getLocalRecoveryHash() ? { recoveryHash: getLocalRecoveryHash() } : {}) }, { merge: true });
    else if (!row.data()?.recoveryHash && getLocalRecoveryHash()) tx.update(ref, { recoveryHash: getLocalRecoveryHash() });
  });
  return (await ref.get()).data()!;
}
export async function protectedOwners() {
  const row = (await getAdminServices().db.doc(controlPath).get()).data();
  return [...new Set([...getRecoveryUids(), ...(Array.isArray(row?.ownerUids) ? row.ownerUids as string[] : [])])];
}
export function requireRecent(identity: DecodedIdToken) {
  if (!recentAuthentication(identity.auth_time)) throw new AccessError("recent-authentication-required", 401);
}
export async function requireOwner(identity: DecodedIdToken) {
  requireRecent(identity);
  if (!(await protectedOwners()).includes(identity.uid)) throw new AccessError("owner-required", 403);
}
export async function recoveryControl(key: unknown) {
  if (typeof key !== "string" || key.length < 40 || key.length > 200) throw new AccessError("recovery-denied", 403);
  const control = (await getAdminServices().db.doc(controlPath).get()).data();
  const expected = String(control?.recoveryHash ?? getLocalRecoveryHash());
  if (!equalDigest(digest(key), expected)) throw new AccessError("recovery-denied", 403);
  // Invalid public requests never initialise configuration. A valid local-only
  // bootstrap key may initialise its digest after it has been checked in memory.
  return control?.recoveryHash ? control : accountControl();
}
export async function identityKey(email: string) {
  const control = await accountControl();
  return createHmac("sha256", String(control.identitySalt)).update(email.trim().toLowerCase()).digest("hex");
}
export async function anonymousId(uid: string) { return "deleted-" + await identityKey("uid:" + uid); }
