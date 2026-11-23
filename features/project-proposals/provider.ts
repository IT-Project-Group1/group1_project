export interface ProposalInput {
  title: string;
  description: string;
  requestedCents: number;
}
export type ProposalStatus = "submitted" | "shortlisted" | "rejected" | "published";
export type ReviewDecision = Exclude<ProposalStatus, "published">;
export interface ProposalImage { path: string; width: number; height: number; }
export interface ProposalImageUpload { bytes: Uint8Array; width: number; height: number; }
export interface Proposal extends ProposalInput {
  id: string;
  status: ProposalStatus;
  votingRoundId?: string;
  image?: ProposalImage;
}
export type ProposalField = keyof ProposalInput;
export type ProposalErrors = Partial<Record<ProposalField, "title" | "description" | "amount">>;
export interface ProposalProvider {
  readonly source: "fixture" | "emulator" | "api";
  list(): Promise<Proposal[]>;
  watch(next: (proposals: Proposal[]) => void, error: () => void): () => void;
  submit(input: ProposalInput, image?: ProposalImageUpload): Promise<Proposal>;
  imageBytes(image: ProposalImage): Promise<Uint8Array>;
  review(proposalId: string, decision: ReviewDecision): Promise<void>;
  publish(proposalId: string): Promise<void>;
}
