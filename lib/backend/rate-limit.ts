import { getAdminServices, AccessError } from "./admin";
/** Durable fixed windows; no paid TTL or in-memory-only serverless counters. */
export async function rateLimit(key: string, limit: number, windowMs = 60000) {
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(key)) throw new AccessError("invalid-request");
  const { db } = getAdminServices(), ref = db.doc(`givingRateLimits/${key}`), now = Date.now();
  await db.runTransaction(async tx => {
    const snapshot = await tx.get(ref), data = snapshot.data();
    if (data && Number(data.expiresAt) > now && Number(data.count) >= limit) throw new AccessError("rate-limited", 429);
    tx.set(ref, { count: data && Number(data.expiresAt) > now ? Number(data.count) + 1 : 1, expiresAt: data && Number(data.expiresAt) > now ? data.expiresAt : now + windowMs });
  });
}
