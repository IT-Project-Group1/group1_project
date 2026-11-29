import type { AccountSession } from "@/lib/account";
import type { Proposal, ProposalProvider } from "./provider";
import { normaliseProposal } from "./validation";
import { imageContentType, imagePath, validImageUpload } from "./image-validation";
import { canSubmitProposal, type ProposalSource } from "@/lib/proposal-source";

/** Offline reference only. Empty unless a test explicitly supplies records and a session. */
export function createFixtureProposalProvider(seed: Proposal[] = [], session: () => AccountSession | null = () => null, source: () => ProposalSource = () => "students"): ProposalProvider {
  const proposals = structuredClone(seed);
  let sequence = 0;
  const images = new Map<string, Uint8Array>();
  const listeners = new Set<(proposals: Proposal[]) => void>();
  const visible = () => structuredClone(session()?.role === "organiser" ? proposals : proposals.filter(proposal => proposal.status === "published"));
  const emit = () => listeners.forEach(next => next(visible()));
  return {
    source: "fixture",
    list: () => Promise.resolve(visible()),
    watch(next) { listeners.add(next); next(visible()); return () => { listeners.delete(next); }; },
    imageBytes(image) {
      const proposal = proposals.find(value => value.image?.path === image.path);
      const bytes = images.get(image.path);
      return bytes && proposal && (proposal.status === "published" || session()?.role === "organiser")
        ? Promise.resolve(new Uint8Array(bytes)) : Promise.reject(new Error("proposal_image_unavailable"));
    },
    submit(input, image) {
      const clean = normaliseProposal(input);
      if (image && !validImageUpload(image)) return Promise.reject(new Error("invalid_proposal_image"));
      if (!session()) return Promise.reject(new Error("proposal_membership_required"));
      if (!canSubmitProposal(source(), session()?.role)) return Promise.reject(new Error("proposal_organiser_only"));
      let id: string;
      do { id = `LOCAL-PROPOSAL-${++sequence}`; } while (proposals.some(proposal => proposal.id === id));
      const path = image ? imagePath(id, imageContentType(image.bytes)!) : undefined;
      const proposal: Proposal = { ...clean, id, status: "submitted", ...(image ? { image: { path: path!, width: image.width, height: image.height } } : {}) };
      if (image) images.set(path!, new Uint8Array(image.bytes));
      proposals.push(proposal);
      emit();
      return Promise.resolve(structuredClone(proposal));
    },
    publish(id) {
      if (session()?.role !== "organiser") return Promise.reject(new Error("proposal_organiser_required"));
      const proposal = proposals.find(proposal => proposal.id === id);
      if (!proposal) return Promise.reject(new Error("proposal_not_found"));
      if (proposal.status !== "shortlisted" && !(source() === "organisers" && proposal.status === "submitted")) return Promise.reject(new Error("proposal_not_shortlisted"));
      proposal.status = "published";
      emit();
      return Promise.resolve();
    },
    review(id, decision) {
      if (session()?.role !== "organiser") return Promise.reject(new Error("proposal_organiser_required"));
      const proposal = proposals.find(proposal => proposal.id === id);
      if (!proposal) return Promise.reject(new Error("proposal_not_found"));
      if (proposal.status === "published" || !["submitted", "shortlisted", "rejected"].includes(decision)) return Promise.reject(new Error("invalid_review_decision"));
      proposal.status = decision;
      emit();
      return Promise.resolve();
    },
  };
}
