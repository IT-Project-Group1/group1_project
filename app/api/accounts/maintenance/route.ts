import { getRecoveryUids } from "@/lib/config/server";
import { AccessError, getAdminServices, verifiedIdentity } from "@/lib/backend/admin";
import { bearer, checkOrigin, readJson, errorResponse } from "@/lib/backend/http";
import { cleanupExpiredUploads } from "@/lib/storage/server";
import { onlineTesting } from "@/lib/config/environment";
import { rateLimit } from "@/lib/backend/rate-limit";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    checkOrigin(request); const identity = await verifiedIdentity(bearer(request));
    if (!getRecoveryUids().includes(identity.uid)) throw new AccessError("owner-required", 403);
    await rateLimit(`maintenance-${identity.uid}`, 5, 60000); const input = await readJson(request);
    if (input.action !== "cleanup-expired") throw new AccessError("invalid-request");
    const { db } = getAdminServices(); let uploads = 0;
    if (onlineTesting()) { const grants = await db.collection("givingUploadGrants").where("expiresAt", "<=", Date.now()).limit(50).get(); for (const uid of new Set(grants.docs.map(row => row.data().ownerUid as string))) uploads += await cleanupExpiredUploads(uid); }
    const expired = await db.collection("givingRateLimits").where("expiresAt", "<=", Date.now()).limit(200).get();
    // A concurrent request may have renewed the counter: recheck under a transaction.
    let counters = 0;
    for (const row of expired.docs) { const removed = await db.runTransaction(async tx => { const data = (await tx.get(row.ref)).data(); if (!data || data.expiresAt > Date.now()) return false; tx.delete(row.ref); return true; }); if (removed) counters++; }
    return Response.json({ uploads, counters }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return errorResponse(error); }
}
