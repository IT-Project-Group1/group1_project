import type { ProposalErrors, ProposalInput } from "./provider";

export const PROPOSAL_LIMIT_CENTS = 10_000_000;

export function validateProposal(input: ProposalInput): ProposalErrors {
  const errors: ProposalErrors = {};
  if (input.title.trim().length < 5 || input.title.trim().length > 120) errors.title = "title";
  if (input.description.trim().length < 20 || input.description.trim().length > 2000) errors.description = "description";
  if (!Number.isSafeInteger(input.requestedCents) || input.requestedCents < 1 || input.requestedCents > PROPOSAL_LIMIT_CENTS) errors.requestedCents = "amount";
  return errors;
}

/** Parse decimal euros as integer cents without floating-point rounding. */
export function parseEuros(value: string): number {
  const match = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : Number.NaN;
}

export function normaliseProposal(input: ProposalInput): ProposalInput {
  if (Object.keys(validateProposal(input)).length) throw new Error("invalid_proposal");
  return { title: input.title.trim(), description: input.description.trim(), requestedCents: input.requestedCents };
}
