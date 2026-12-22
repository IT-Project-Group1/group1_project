import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { getServerEnvironment } from "@/lib/config/server";
import { getPublicOnlineConfig } from "@/lib/config/environment";
import { AccessError, getAdminServices } from "@/lib/backend/admin";
import { onlineReference, MAX_ONLINE_FILE_BYTES } from "./reference";

export function storageAdmin() {
  const config = getServerEnvironment();
  if (config.mode !== "online-test" || !config.supabaseSecret) throw new AccessError("storage-unavailable", 503);
  return createClient(getPublicOnlineConfig().supabaseUrl, config.supabaseSecret, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function deleteOnlineObject(path: string) {
  const ref = onlineReference(path); if (!ref) throw new AccessError("invalid-file");
  const { error } = await storageAdmin().storage.from(ref.bucket).remove([ref.object]);
  if (error) throw new AccessError("storage-unavailable", 503);
}
export async function downloadOnlineImage(path: string) {
  const bytes = await readOnlineObject(path);
  if (bytes.length > 2 * 1024 * 1024 || !onlineReference(path, "image")) throw new AccessError("image-not-found", 404);
  return bytes;
}
export async function readOnlineObject(path: string) {
  const ref = onlineReference(path); if (!ref) throw new AccessError("invalid-file");
  const { data, error } = await storageAdmin().storage.from(ref.bucket).download(ref.object);
  if (error || !data || data.size > MAX_ONLINE_FILE_BYTES) throw new AccessError("file-unavailable", 404);
  return new Uint8Array(await data.arrayBuffer());
}
/** Decode actual pixels, reject animation/decompression bombs, and never trust MIME alone. */
export async function inspectImage(bytes: Uint8Array, optimised = false) {
  try {
    if (bytes.length < 12 || bytes.length > (optimised ? 2 * 1024 * 1024 : MAX_ONLINE_FILE_BYTES)) throw new Error("size");
    const meta = await sharp(bytes, { limitInputPixels: 20_000_000, animated: false }).metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format ?? "") || !meta.width || !meta.height || (meta.pages ?? 1) > 1 || (optimised && (meta.format !== "webp" || Math.max(meta.width, meta.height) > 1600))) throw new Error("format");
    await sharp(bytes, { limitInputPixels: 20_000_000 }).stats();
    return { width: meta.width, height: meta.height };
  } catch { throw new AccessError("invalid-file"); }
}
export async function cleanupExpiredUploads(ownerUid: string, now = Date.now()) {
  const { db } = getAdminServices();
  const rows = await db.collection("givingUploadGrants").where("ownerUid", "==", ownerUid).where("expiresAt", "<=", now).limit(50).get();
  let removed = 0;
  for (const row of rows.docs) {
    const grant = row.data();
    if (grant.expiresAt > now) continue;
    if (grant.status === "attached") {
      const { error } = await storageAdmin().from("upload_grants").delete().eq("id", row.id);
      if (error) throw new AccessError("storage-unavailable", 503);
      await row.ref.delete(); continue;
    }
    // Reserve cleanup first. Final attachment rechecks this status transactionally.
    const claimed = await db.runTransaction(async tx => { const latest = (await tx.get(row.ref)).data(); if (!latest || latest.status === "attached" || latest.expiresAt > now) return false; tx.update(row.ref, { status: "expired" }); return true; });
    if (!claimed) continue;
    await deleteOnlineObject(grant.path);
    const { error } = await storageAdmin().from("upload_grants").delete().eq("id", row.id);
    if (error) throw new AccessError("storage-unavailable", 503);
    await row.ref.delete(); removed++;
  }
  return removed;
}
