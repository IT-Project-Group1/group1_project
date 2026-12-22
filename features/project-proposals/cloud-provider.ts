"use client";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { getDemoServices } from "@/lib/firebase/client";
import { getAccountProvider } from "@/lib/account";
import { authenticatedRequest } from "@/lib/backend/client";
import { getPublicOnlineConfig } from "@/lib/config/environment";
import { onlineReference } from "@/lib/storage/reference";
import { decodeProposalRound } from "./round-groups";
import type { Proposal, ProposalProvider, ProposalEvidenceUpload } from "./provider";
import { imageContentType } from "./image-validation";
const endpoint = "/api/online/proposals";
export function createCloudProposalProvider(): ProposalProvider {
  async function upload(proposalId: string, purpose: "image" | "evidence", bytes: Uint8Array, contentType: string, name?: string) {
    const grant = await authenticatedRequest<{ path: string; bucket: string; object: string }>(endpoint, { action: "reserve", proposalId, purpose, contentType, name, size: bytes.length });
    const config = getPublicOnlineConfig(), token = await getDemoServices().auth.currentUser?.getIdToken();
    if (!token) throw new Error("sign-in-required");
    const response = await fetch(`${config.supabaseUrl}/storage/v1/object/${grant.bucket}/${grant.object}`, { method: "POST", headers: { Authorization: `Bearer ${token}`, apikey: config.supabaseKey, "Content-Type": contentType, "x-upsert": "false" }, body: new Uint8Array(bytes).buffer });
    if (!response.ok) throw new Error("storage-unavailable");
    return grant.path;
  }
  const provider: ProposalProvider = {
    source: "api",
    async list() { if (getDemoServices().auth.currentUser) return authenticatedRequest<Proposal[]>(endpoint); return new Promise((resolve, reject) => { const stop = onSnapshot(query(collection(getDemoServices().db, "givingPublicProposals"), where("status", "==", "published")), rows => { stop(); resolve(rows.docs.map(row => ({ ...row.data(), id: row.id }) as Proposal)); }, reject); }); },
    listMine: () => authenticatedRequest<Proposal[]>(`${endpoint}?mine=1`),
    watch(next, error) {
      let active = true, stop: (() => void) | undefined;
      void getAccountProvider().current().then(account => { if (!active) return; const privateView = account?.role === "organiser"; const source = collection(getDemoServices().db, privateView ? "givingProposals" : "givingPublicProposals"); stop = onSnapshot(privateView ? source : query(source, where("status", "==", "published")), rows => next(rows.docs.map(row => ({ ...row.data(), id: row.id }) as Proposal)), error); }).catch(error);
      return () => { active = false; stop?.(); };
    },
    watchRounds(next, error) { return onSnapshot(collection(getDemoServices().db, "givingPublicRounds"), rows => { try { next(rows.docs.filter(row => !row.data().deletionPending).map(row => decodeProposalRound(row.id, row.data()))); } catch { error(); } }, error); },
    async submit(input, image, attachment?: ProposalEvidenceUpload) {
      const proposalId = crypto.randomUUID();
      const picture = image ? await upload(proposalId, "image", image.bytes, imageContentType(image.bytes)!) : undefined;
      const evidence = attachment ? await upload(proposalId, "evidence", attachment.bytes, attachment.contentType, attachment.name) : undefined;
      return authenticatedRequest<Proposal>(endpoint, { action: "submit", proposalId, input, image: picture, evidence });
    },
    async imageBytes(image) {
      if (!onlineReference(image.path, "image")) throw new Error("invalid_proposal_image");
      const token = await getDemoServices().auth.currentUser?.getIdToken();
      const response = await fetch(`/api/online/image?path=${encodeURIComponent(image.path)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: "no-store" });
      if (!response.ok) throw new Error("image-unavailable"); return new Uint8Array(await response.arrayBuffer());
    },
    evidence: id => authenticatedRequest(`${endpoint}?evidence=${encodeURIComponent(id)}`),
    async evidenceBytes(id) { const { url } = await authenticatedRequest<{ url: string }>(endpoint, { action: "document", id }); const response = await fetch(url, { cache: "no-store" }); if (!response.ok) throw new Error("file-unavailable"); return new Uint8Array(await response.arrayBuffer()); },
    async review(id, decision) { await authenticatedRequest(endpoint, { action: "review", id, decision }); },
    async publish(id) { await authenticatedRequest(endpoint, { action: "review", id, decision: "published" }); },
  };
  return provider;
}
