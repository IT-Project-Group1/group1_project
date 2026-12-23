import { getAdminServices, trustedAccount, verifiedIdentity, AccessError } from "@/lib/backend/admin";
import { synchroniseClaims } from "@/lib/backend/registration";
import { bearer, checkOrigin, errorResponse, readJson } from "@/lib/backend/http";
import { decideRequest } from "@/features/organiser-approval/server";
import { rateLimit } from "@/lib/backend/rate-limit";
import { requireRecent } from "@/features/account-lifecycle/control";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const { identity, profile } = await trustedAccount(bearer(request)), { db } = getAdminServices();
    if (profile.role !== "organiser") {
      const row = await db.doc(`givingOrganiserRequests/${identity.uid}`).get();
      return Response.json({ requests: row.exists ? [{ ...row.data(), uid: identity.uid }] : [], notifications: [] }, { headers: { "Cache-Control": "no-store" } });
    }
    const [requests, notifications] = await Promise.all([db.collection("givingOrganiserRequests").orderBy("createdAt", "desc").limit(100).get(), db.collection(`givingNotifications/${identity.uid}/items`).orderBy("createdAt", "desc").limit(100).get()]);
    return Response.json({ requests: requests.docs.map(row => ({ ...row.data(), uid: row.id })), notifications: notifications.docs.map(row => ({ ...row.data(), id: row.id })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request); const input = await readJson(request);
    if (input.action === "refresh-claims") {
      const user = await verifiedIdentity(bearer(request)); await rateLimit(`claims-${user.uid}`, 10, 60000); await synchroniseClaims(user.uid); return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    }
    const { identity } = await trustedAccount(bearer(request), true);
    await rateLimit(`approval-${identity.uid}`, 20, 60000);
    if (input.action === "mark-read" && typeof input.uid === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(input.uid)) {
      await getAdminServices().db.doc(`givingNotifications/${identity.uid}/items/${input.uid}`).update({ read: true });
    } else if (input.action === "decide" && typeof input.uid === "string" && typeof input.decision === "string") { requireRecent(identity); await decideRequest(identity.uid, input.uid, input.decision); }
    else throw new AccessError("invalid-request");
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return errorResponse(error); }
}
