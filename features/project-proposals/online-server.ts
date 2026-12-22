import { randomUUID } from "node:crypto";
import { getAdminServices, AccessError } from "@/lib/backend/admin";
import { submissionContext, validDocumentId } from "@/lib/backend/proposal-access";
import { storageAdmin, readOnlineObject, inspectImage, cleanupExpiredUploads } from "@/lib/storage/server";
import { MAX_ONLINE_FILE_BYTES, onlineReference } from "@/lib/storage/reference";
import { splitProposalInput } from "./validation";
import { evidenceContentType, decodeEvidence } from "./evidence-file";
import type { ProposalInput, ProposalImage, ProposalEvidenceFile } from "./provider";

export function publicProposal(id: string, row: Record<string, unknown>) {
  return { id, title: row.title, description: row.description, requestedCents: row.requestedCents, status: row.status, votingRoundId: row.votingRoundId, ...(row.image ? { image: row.image } : {}) };
}
export async function reserveUpload(uid: string, body: Record<string, unknown>) {
  const { db } = getAdminServices(); const context = await submissionContext(uid);
  await cleanupExpiredUploads(uid);
  const proposalId = validDocumentId(body.proposalId), purpose = body.purpose;
  if (purpose !== "image" && purpose !== "evidence") throw new AccessError("invalid-file");
  if ((await db.doc(`givingProposals/${proposalId}`).get()).exists) throw new AccessError("proposal_locked", 409);
  const type = String(body.contentType), extensions: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const size = body.size;
  if (!(type in extensions) || (purpose === "image" && type !== "image/webp") || typeof size !== "number" || !Number.isSafeInteger(size) || size < 12 || size > (purpose === "image" ? 2 * 1024 * 1024 : MAX_ONLINE_FILE_BYTES)) throw new AccessError("invalid-file");
  const id = randomUUID(), bucket = purpose === "image" ? "project-images" : "supporting-documents", object = `${proposalId}/${id}.${extensions[type]}`;
  const path = `supabase:${bucket}/${object}`, expiresAt = Date.now() + 10 * 60 * 1000;
  const base = typeof body.name === "string" ? [...body.name].map(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127 || character === "/" || character === "\\" ? "_" : character).join("").replace(/\.[^.]*$/, "").trim().slice(0, 140) : "attachment";
  const name = `${base || "attachment"}.${extensions[type]}`;
  await db.doc(`givingUploadGrants/${id}`).create({ ownerUid: uid, proposalId, votingRoundId: context.schedule.activeRoundId, purpose, path, size, contentType: type, name, status: "pending", expiresAt });
  const { error } = await storageAdmin().from("upload_grants").insert({ id, owner_uid: uid, bucket_id: bucket, object_name: object, content_type: type, max_bytes: size, expires_at: new Date(expiresAt).toISOString() });
  if (error) { await db.doc(`givingUploadGrants/${id}`).delete(); throw new AccessError("storage-unavailable", 503); }
  return { path, bucket, object };
}
export async function submitOnlineProposal(uid: string, body: Record<string, unknown>) {
  const { db } = getAdminServices();
  const id = validDocumentId(body.proposalId);
  let clean: ReturnType<typeof splitProposalInput>;
  try { if (!body.input || typeof body.input !== "object") throw new Error(); clean = splitProposalInput(body.input as ProposalInput); } catch { throw new AccessError("invalid-proposal"); }
  const { proposal, evidence } = clean;
  const assets: { grantId: string; path: string; image?: ProposalImage; file?: ProposalEvidenceFile }[] = [];
  for (const purpose of ["image", "evidence"] as const) {
    if (body[purpose] === undefined) continue;
    const ref = onlineReference(body[purpose], purpose, id); if (!ref) throw new AccessError("invalid-file");
    const grant = (await db.doc(`givingUploadGrants/${ref.grantId}`).get()).data();
    if (!grant || grant.ownerUid !== uid || grant.proposalId !== id || grant.status !== "pending" || grant.expiresAt <= Date.now() || grant.path !== body[purpose]) throw new AccessError("invalid-file", 403);
    const bytes = await readOnlineObject(grant.path);
    if (bytes.length !== grant.size || evidenceContentType(bytes) !== grant.contentType) throw new AccessError("invalid-file");
    const dimensions = grant.contentType.startsWith("image/") ? await inspectImage(bytes, purpose === "image") : null;
    if (grant.contentType === "application/pdf" && !String.fromCharCode(...bytes.slice(-2048)).includes("%%EOF")) throw new AccessError("invalid-file");
    assets.push({ grantId: ref.grantId, path: grant.path, ...(purpose === "image" ? { image: { path: grant.path, ...dimensions! } } : { file: { path: grant.path, name: grant.name, contentType: grant.contentType, size: grant.size } }) });
  }
  const image = assets.find(asset => asset.image)?.image, file = assets.find(asset => asset.file)?.file;
  const result = await db.runTransaction(async tx => {
    const context = await submissionContext(uid, tx), record = db.doc(`givingProposals/${id}`);
    const existing = await tx.get(record);
    const grants = await Promise.all(assets.map(asset => tx.get(db.doc(`givingUploadGrants/${asset.grantId}`))));
    if (existing.exists) throw new AccessError("proposal_locked", 409);
    for (const grant of grants) { const data = grant.data(); if (!data || data.ownerUid !== uid || data.status !== "pending" || data.expiresAt <= Date.now() || data.votingRoundId !== context.schedule.activeRoundId) throw new AccessError("invalid-file", 403); }
    const row = { ...proposal, status: "submitted", creatorUid: uid, roundId: "university", votingRoundId: context.schedule.activeRoundId!, ...(image ? { image } : {}) };
    tx.create(record, row);
    if (evidence || file) tx.create(db.doc(`givingProposalEvidence/${id}`), { ...evidence, ...(file ? { file } : {}), creatorUid: uid });
    for (const grant of grants) tx.update(grant.ref, { status: "attached" });
    return publicProposal(id, row);
  });
  // Uploaded objects cannot be overwritten by clients. Expired SQL grants are harmless
  // and can be removed by the explicit cleanup operation if this acknowledgement fails.
  for (const asset of assets) await storageAdmin().from("upload_grants").delete().eq("id", asset.grantId);
  return result;
}
export async function reviewOnlineProposal(id: string, decision: unknown) {
  const { db } = getAdminServices();
  if (!["submitted", "shortlisted", "rejected", "published"].includes(String(decision))) throw new AccessError("invalid_review_decision");
  await db.runTransaction(async tx => {
    const ref = db.doc(`givingProposals/${validDocumentId(id)}`), row = (await tx.get(ref)).data();
    if (!row || row.status === "published") throw new AccessError("proposal_locked", 409);
    const round = (await tx.get(db.doc(`givingVotingRounds/${validDocumentId(row.votingRoundId)}`))).data();
    if (!round || round.status !== "draft" || round.deletionPending || (decision === "published" && row.status !== "shortlisted")) throw new AccessError("proposal_locked", 409);
    tx.update(ref, { status: decision });
    if (decision === "published") tx.set(db.doc(`givingPublicProposals/${id}`), publicProposal(id, { ...row, status: "published" }));
  });
}
export async function onlineEvidence(id: string) { const row = await getAdminServices().db.doc(`givingProposalEvidence/${validDocumentId(id)}`).get(); return row.exists ? decodeEvidence(row.data()!, id) : null; }
