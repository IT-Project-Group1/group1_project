export type RequestStatus = "pending" | "approved" | "rejected";
export function decisionError(input: { actor: string; applicant: string; organiser: boolean; status: RequestStatus; decision: string; activeCount: number }): string | null {
  if (!input.organiser || input.actor === input.applicant) return "organiser-required";
  if (input.status !== "pending") return "request-resolved";
  if (input.decision !== "approved" && input.decision !== "rejected") return "invalid-decision";
  if (input.decision === "approved" && input.activeCount >= 3) return "organiser-limit";
  return null;
}
