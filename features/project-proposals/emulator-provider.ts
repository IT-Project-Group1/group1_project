import { addDoc, collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, onSnapshot, query, serverTimestamp, setDoc, where, updateDoc, writeBatch, type QuerySnapshot } from "firebase/firestore";
import { deleteObject, getBytes, ref, uploadBytes } from "firebase/storage";
import { getAccountProvider } from "@/lib/account";
import { getDemoServices, getDemoStorage } from "@/lib/firebase/client";
import { canSubmitProposal, isProposalSource } from "@/lib/proposal-source";
import type { Proposal, ProposalProvider } from "./provider";
import { normaliseProposal } from "./validation";
import { imageContentType, imagePath, MAX_IMAGE_BYTES, validImageReference, validImageUpload } from "./image-validation";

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
  async function visibleSource() {
    const account = await accounts.current();
    const source = collection(getDemoServices().db, "givingProposals");
    return account?.role === "organiser" ? source : query(source, where("status", "==", "published"));
  }
  return {
    source: "emulator",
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
    async submit(input, image) {
      const clean = normaliseProposal(input);
      if (image && !validImageUpload(image)) throw new Error("invalid_proposal_image");
      const account = await accounts.current();
      if (!account) throw new Error("proposal_membership_required");
      const { db } = getDemoServices();
      const schedule = await getDocFromServer(doc(db, "givingRoundSchedules", "university"));
      if (!schedule.exists()) throw new Error("proposal_window_required");
      const source: unknown = schedule.data().proposalSource;
      if (source !== undefined && !isProposalSource(source)) throw new Error("invalid_proposal_source");
      if (!canSubmitProposal(source, account.role)) throw new Error("proposal_organiser_only");
      const scope = typeof schedule.data().activeRoundId === "string" ? { votingRoundId: schedule.data().activeRoundId as string } : {};
      if (image) {
        const record = doc(collection(db, "givingProposals"));
        const claim = doc(db, "givingProposalImages", record.id);
        const contentType = imageContentType(image.bytes)!;
        const storageRef = ref(getDemoStorage(), imagePath(record.id, contentType));
        const metadata = { path: imagePath(record.id, contentType), width: image.width, height: image.height };
        await setDoc(claim, { ownerUid: account.id, status: "pending", createdAt: serverTimestamp(), expiresAt: schedule.data().proposalClosesAt });
        try {
          await uploadBytes(storageRef, image.bytes, { contentType, customMetadata: {} });
          const batch = writeBatch(db);
          batch.set(record, { ...clean, ...scope, creatorUid: account.id, status: "submitted", roundId: "university", image: metadata });
          batch.update(claim, { status: "attached" });
          await batch.commit();
          return { ...clean, ...scope, id: record.id, status: "submitted", image: metadata };
        } catch (error) {
          // Rules deny cleanup of a committed image if an acknowledgement was interrupted.
          await deleteObject(storageRef).catch(() => {});
          await deleteDoc(claim).catch(() => {});
          throw error;
        }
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
