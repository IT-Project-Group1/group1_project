export interface ProposalEvidence {
  supportingUrl?: string;
  /** Existing private notes remain readable; new forms use links and attachments. */
  supportingInformation?: string;
  file?: ProposalEvidenceFile;
}
export interface ProposalEvidenceFile { path: string; name: string; contentType: string; size: number; }
export interface ProposalEvidenceUpload { bytes: Uint8Array; name: string; contentType: string; }
export interface ProposalInput extends Omit<ProposalEvidence, "file"> {
  title: string;
  description: string;
  requestedCents: number;
}
export type ProposalStatus = "submitted" | "shortlisted" | "rejected" | "published";
export type ReviewDecision = Exclude<ProposalStatus, "published">;
export interface ProposalImage { path: string; width: number; height: number; }
export interface ProposalImageUpload { bytes: Uint8Array; width: number; height: number; }
export interface ProposalRound {
  id: string; title: string; opensAt: number; deletionPending?: boolean;
  status?: "draft" | "open" | "closed" | "published";
  closesAt?: number;
  audience?: "university" | "public";
}
export interface Proposal extends Omit<ProposalInput, keyof ProposalEvidence> {
  id: string;
  status: ProposalStatus;
  votingRoundId?: string;
  image?: ProposalImage;
}
export type ProposalField = keyof ProposalInput;
export type ProposalErrors = Partial<Record<ProposalField, "title" | "description" | "amount" | "supportingUrl" | "supportingInformation">>;
export interface ProposalProvider {
  readonly source: "fixture" | "emulator" | "api";
  list(): Promise<Proposal[]>;
  listMine(): Promise<Proposal[]>;
  watch(next: (proposals: Proposal[]) => void, error: () => void): () => void;
  watchRounds(next: (rounds: ProposalRound[]) => void, error: () => void): () => void;
  submit(input: ProposalInput, image?: ProposalImageUpload, attachment?: ProposalEvidenceUpload): Promise<Proposal>;
  imageBytes(image: ProposalImage): Promise<Uint8Array>;
  evidence(proposalId: string): Promise<ProposalEvidence | null>;
  evidenceBytes(proposalId: string): Promise<Uint8Array>;
  review(proposalId: string, decision: ReviewDecision): Promise<void>;
  publish(proposalId: string): Promise<void>;
}
