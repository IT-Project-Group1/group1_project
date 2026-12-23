import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { initializeFirestore, getFirestore } from "firebase-admin/firestore";
import { getServerEnvironment } from "@/lib/config/server";

export function getAdminServices() {
  const config = getServerEnvironment(), name = `oc-${config.mode}-admin`;
  let app = getApps().find(value => value.name === name);
  if (!app) {
    if (config.mode === "online-test" && (!config.clientEmail || !config.privateKey)) throw new Error("Online administrative credentials are not configured");
    app = initializeApp({ projectId: config.projectId, ...(config.mode === "online-test" ? { credential: cert({ projectId: config.projectId, clientEmail: config.clientEmail, privateKey: config.privateKey }) } : {}) }, name);
    // The local REST fallback requests ADC even with an emulator host. gRPC's
    // emulator transport uses no cloud credentials; cloud functions prefer REST.
    initializeFirestore(app, { preferRest: config.mode === "online-test" });
  }
  return { auth: getAuth(app), db: getFirestore(app) };
}
export class AccessError extends Error { constructor(readonly code: string, readonly status = 400) { super(code); } }
export async function verifiedIdentity(token: string | null) {
  if (!token || token.length > 20000) throw new AccessError("sign-in-required", 401);
  try {
    const identity = await getAdminServices().auth.verifyIdToken(token, true);
    if (!identity.email || identity.firebase?.sign_in_provider === "anonymous") throw new Error("ineligible");
    return identity;
  } catch { throw new AccessError("sign-in-required", 401); }
}
export async function trustedAccount(token: string | null, organiser = false) {
  const identity = await verifiedIdentity(token);
  const profile = await getAdminServices().db.doc(`givingAccounts/${identity.uid}`).get();
  const data = profile.data();
  if (!data || !["participant", "organiser", "applicant"].includes(String(data.role)) || data.disabled || data.claimsPending || data.deletionPending) throw new AccessError("account-required", 403);
  if ((await getAdminServices().db.doc("givingAccountControl/state").get()).data()?.resetInProgress) throw new AccessError("reset-in-progress", 409);
  if (getServerEnvironment().mode === "online-test" && (identity.role !== "authenticated" || identity.app_role !== data.role)) throw new AccessError("refresh-token-required", 403);
  if (organiser && data.role !== "organiser") throw new AccessError("organiser-required", 403);
  return { identity, profile: data };
}
