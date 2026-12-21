import { addDoc, collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, onSnapshot, query, serverTimestamp, setDoc, where, updateDoc, writeBatch, type QuerySnapshot } from "firebase/firestore";
import { deleteObject, getBytes, ref, uploadBytes } from "firebase/storage";
import { getAccountProvider } from "@/lib/account";
import { getDemoServices, getDemoStorage } from "@/lib/firebase/client";
import { canSubmitProposal, isProposalSource } from "@/lib/proposal-source";
import type { Proposal, ProposalProvider } from "./provider";
import { normaliseProposal, splitProposalInput } from "./validation";
import { imageContentType, imagePath, MAX_IMAGE_BYTES, validImageReference, validImageUpload } from "./image-validation";
import { decodeEvidence, evidenceContentType, evidenceFile, MAX_EVIDENCE_BYTES, validEvidenceUpload } from "./evidence-file";
import { decodeProposalRound } from "./round-groups";

function decode(result: QuerySnapshot): Proposal[] {
  return result.docs.map<Proposal>(record => {
    const row = record.data();
    if (typeof row.title !== "string" || typeof row.description !== "string" || typeof row.requestedCents !== "number" || (row.status !== "submitted" && row.status !== "shortlisted" && row.status !== "rejected" && row.status !== "published")) throw new Error("invalid_stored_proposal");
    const clean = normaliseProposal({ title: row.title, description: row.description, requestedCents: row.requestedCents });
    if (row.image !== undefined && !validImageReference(row.image, record.id)) throw new Error("invalid_stored_proposal_image");
    return { ...clean, id: record.id, status: row.status, ...(typeof row.votingRoundId === "string" ? { votingRoundId: row.votingRoundId } : {}), ...(row.image ? { image: row.image } : {}) };
  }).sort((a,b) => a.id.localeCompare(b.id));
}

export function createEmulatorProposalProvider(): ProposalProvider {
  const accounts = getAccountProvider();
  async function loadEvidence(id: string) {
    if ((await accounts.current())?.role !== "organiser") throw new Error("proposal_organiser_required");
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new Error("invalid_proposal_id");
    const row = await getDocFromServer(doc(getDemoServices().db, "givingProposalEvidence", id));
    return row.exists() ? decodeEvidence(row.data(), id) : null;
  }
  async function visibleSource() {
    const account = await accounts.current();
    const source = collection(getDemoServices().db, "givingProposals");
    return account?.role === "organiser" ? source : query(source, where("status", "==", "published"));
  }
  return {
    source: "emulator",
    async listMine() {
      const account = await accounts.current();
      if (!account) throw new Error("proposal_membership_required");
      const source = query(collection(getDemoServices().db, "givingProposals"), where("status", "==", "published"), where("creatorUid", "==", account.id));
      return decode(await getDocsFromServer(source));
    },
    watchRounds(next, error) {
      return onSnapshot(collection(getDemoServices().db, "givingVotingRounds"), { includeMetadataChanges: true }, snapshot => {
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
        try { next(snapshot.docs.map(row => decodeProposalRound(row.id, row.data()))); } catch { error(); }
      }, error);
    },
    evidence: loadEvidence,
    async evidenceBytes(id) {
      const evidence = await loadEvidence(id);
      if (!evidence?.file) throw new Error("proposal_evidence_file_unavailable");
      const bytes = new Uint8Array(await getBytes(ref(getDemoStorage(), evidence.file.path), MAX_EVIDENCE_BYTES));
      if (bytes.length !== evidence.file.size || evidenceContentType(bytes) !== evidence.file.contentType) throw new Error("invalid_stored_evidence_file");
      return bytes;
    },
    async list() { return decode(await getDocsFromServer(await visibleSource())); },
    watch(next, error) {
      let active = true;
      let stop: (() => void) | undefined;
      void visibleSource().then(async source => {
        const first = await getDocsFromServer(source);
        if (!active) return;
        if (!first.metadata.hasPendingWrites) next(decode(first));
        stop = onSnapshot(source, { includeMetadataChanges: true }, snapshot => {
          if (!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
          try { next(decode(snapshot)); } catch { error(); }
        }, () => { if (active) error(); });
      }).catch(() => { if (active) error(); });
      return () => { active = false; stop?.(); };
    },
    async imageBytes(image) {
      if (!validImageReference(image)) throw new Error("invalid_proposal_image");
      await accounts.current();
      return new Uint8Array(await getBytes(ref(getDemoStorage(), image.path), MAX_IMAGE_BYTES));
    },
    async submit(input, image, attachment) {
      const { proposal: clean, evidence } = splitProposalInput(input);
      if (image && !validImageUpload(image)) throw new Error("invalid_proposal_image");
      if (attachment && !validEvidenceUpload(attachment)) throw new Error("invalid_proposal_evidence_file");
      const account = await accounts.current();
      if (!account) throw new Error("proposal_membership_required");
      const { db } = getDemoServices();
      const schedule = await getDocFromServer(doc(db, "givingRoundSchedules", "university"));
      if (!schedule.exists()) throw new Error("proposal_window_required");
      const source: unknown = schedule.data().proposalSource;
      if (source !== undefined && !isProposalSource(source)) throw new Error("invalid_proposal_source");
      if (!canSubmitProposal(source, account.role)) throw new Error("proposal_organiser_only");
      const scope = typeof schedule.data().activeRoundId === "string" ? { votingRoundId: schedule.data().activeRoundId as string } : {};
      if (image || attachment) {
        const record = doc(collection(db, "givingProposals"));
        const claim = image ? doc(db, "givingProposalImages", record.id) : null;
        const fileClaim = attachment ? doc(db, "givingEvidenceUploads", record.id) : null;
        const contentType = image ? imageContentType(image.bytes)! : null;
        const metadata = image ? { path: imagePath(record.id, contentType!), width: image.width, height: image.height } : null;
        const file = attachment ? evidenceFile(record.id, attachment) : null;
        const storageRef = metadata ? ref(getDemoStorage(), metadata.path) : null;
        const fileRef = file ? ref(getDemoStorage(), file.path) : null;
        const pending = { ownerUid: account.id, status: "pending", createdAt: serverTimestamp(), expiresAt: schedule.data().proposalClosesAt };
        try {
          if (claim) await setDoc(claim, pending);
          if (fileClaim) await setDoc(fileClaim, pending);
          if (storageRef && image) await uploadBytes(storageRef, image.bytes, { contentType: contentType!, customMetadata: {} });
          if (fileRef && attachment) await uploadBytes(fileRef, attachment.bytes, { contentType: attachment.contentType, customMetadata: {} });
          const batch = writeBatch(db);
          batch.set(record, { ...clean, ...scope, creatorUid: account.id, status: "submitted", roundId: "university", ...(metadata ? { image: metadata } : {}) });
          if (claim) batch.update(claim, { status: "attached" });
          if (fileClaim) batch.update(fileClaim, { status: "attached" });
          if (evidence || file) batch.set(doc(db, "givingProposalEvidence", record.id), { ...evidence, ...(file ? { file } : {}), creatorUid: account.id });
          await batch.commit();
          return { ...clean, ...scope, id: record.id, status: "submitted", ...(metadata ? { image: metadata } : {}) };
        } catch (error) {
          // Rules deny cleanup of committed assets if an acknowledgement was interrupted.
          for (const asset of [storageRef, fileRef]) if (asset) await deleteObject(asset).catch(() => {});
          for (const pendingClaim of [claim, fileClaim]) if (pendingClaim) await deleteDoc(pendingClaim).catch(() => {});
          throw error;
        }
      }
      if (evidence) {
        const record = doc(collection(db, "givingProposals"));
        const batch = writeBatch(db);
        batch.set(record, { ...clean, ...scope, creatorUid: account.id, status: "submitted", roundId: "university" });
        batch.set(doc(db, "givingProposalEvidence", record.id), { ...evidence, creatorUid: account.id });
        await batch.commit();
        return { ...clean, ...scope, id: record.id, status: "submitted" };
      }
      const record = await addDoc(collection(db, "givingProposals"), { ...clean, ...scope, creatorUid: account.id, status: "submitted", roundId: "university" });
      return { ...clean, ...scope, id: record.id, status: "submitted" };
    },
    async publish(id) {
      if ((await accounts.current())?.role !== "organiser") throw new Error("proposal_organiser_required");
      await updateDoc(doc(getDemoServices().db, "givingProposals", id), { status: "published" });
    },
    async review(id, decision) {
      if ((await accounts.current())?.role !== "organiser") throw new Error("proposal_organiser_required");
      if (decision !== "submitted" && decision !== "shortlisted" && decision !== "rejected") throw new Error("invalid_review_decision");
      await updateDoc(doc(getDemoServices().db, "givingProposals", id), { status: decision });
    },
  };
}
