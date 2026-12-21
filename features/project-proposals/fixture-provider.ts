import type { AccountSession } from "@/lib/account";
import type { Proposal, ProposalEvidence, ProposalProvider, ProposalRound } from "./provider";
import { splitProposalInput } from "./validation";
import { imageContentType, imagePath, validImageUpload } from "./image-validation";
import { canSubmitProposal, type ProposalSource } from "@/lib/proposal-source";
import { evidenceFile, validEvidenceUpload } from "./evidence-file";

/** Offline reference only. Empty unless a test explicitly supplies records and a session. */
export function createFixtureProposalProvider(seed: Proposal[] = [], session: () => AccountSession | null = () => null, source: () => ProposalSource = () => "students", rounds: ProposalRound[] = [], ownership: Record<string, string> = {}): ProposalProvider {
  const proposals = structuredClone(seed);
  const catalogue = structuredClone(rounds);
  const authors = new Map(Object.entries(ownership));
  let sequence = 0;
  const images = new Map<string, Uint8Array>();
  const evidence = new Map<string, ProposalEvidence>();
  const attachments = new Map<string, Uint8Array>();
  const listeners = new Set<(proposals: Proposal[]) => void>();
  const visible = () => structuredClone(session()?.role === "organiser" ? proposals : proposals.filter(proposal => proposal.status === "published"));
  const emit = () => listeners.forEach(next => next(visible()));
  return {
    source: "fixture",
    listMine() {
      const account = session();
      if (!account) return Promise.reject(new Error("proposal_membership_required"));
      return Promise.resolve(structuredClone(proposals.filter(proposal => proposal.status === "published" && authors.get(proposal.id) === account.id)));
    },
    watchRounds(next) { next(structuredClone(catalogue)); return () => {}; },
    evidence(id) {
      if (session()?.role !== "organiser") return Promise.reject(new Error("proposal_organiser_required"));
      return Promise.resolve(structuredClone(evidence.get(id) ?? null));
    },
    evidenceBytes(id) {
      if (session()?.role !== "organiser") return Promise.reject(new Error("proposal_organiser_required"));
      const bytes = attachments.get(id);
      return bytes ? Promise.resolve(new Uint8Array(bytes)) : Promise.reject(new Error("proposal_evidence_file_unavailable"));
    },
    list: () => Promise.resolve(visible()),
    watch(next) { listeners.add(next); next(visible()); return () => { listeners.delete(next); }; },
    imageBytes(image) {
      const proposal = proposals.find(value => value.image?.path === image.path);
      const bytes = images.get(image.path);
      return bytes && proposal && (proposal.status === "published" || session()?.role === "organiser")
        ? Promise.resolve(new Uint8Array(bytes)) : Promise.reject(new Error("proposal_image_unavailable"));
    },
    submit(input, image, attachment) {
      const { proposal: clean, evidence: supporting } = splitProposalInput(input);
      if (image && !validImageUpload(image)) return Promise.reject(new Error("invalid_proposal_image"));
      if (attachment && !validEvidenceUpload(attachment)) return Promise.reject(new Error("invalid_proposal_evidence_file"));
      if (!session()) return Promise.reject(new Error("proposal_membership_required"));
      if (!canSubmitProposal(source(), session()?.role)) return Promise.reject(new Error("proposal_organiser_only"));
      let id: string;
      do { id = `LOCAL-PROPOSAL-${++sequence}`; } while (proposals.some(proposal => proposal.id === id));
      const path = image ? imagePath(id, imageContentType(image.bytes)!) : undefined;
      const proposal: Proposal = { ...clean, id, status: "submitted", ...(image ? { image: { path: path!, width: image.width, height: image.height } } : {}) };
      if (image) images.set(path!, new Uint8Array(image.bytes));
      if (supporting || attachment) evidence.set(id, { ...supporting, ...(attachment ? { file: evidenceFile(id, attachment) } : {}) });
      if (attachment) attachments.set(id, new Uint8Array(attachment.bytes));
      proposals.push(proposal);
      authors.set(id, session()!.id);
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
