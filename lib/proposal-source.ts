export type ProposalSource = "students" | "organisers";
export function isProposalSource(value: unknown): value is ProposalSource {
  return value === "students" || value === "organisers";
}
export function canSubmitProposal(source: ProposalSource | undefined, role: "participant" | "organiser" | "applicant" | null | undefined) {
  return role === "organiser" || (role === "participant" && source !== "organisers");
}
