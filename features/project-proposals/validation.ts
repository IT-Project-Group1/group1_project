import type { ProposalErrors, ProposalEvidence, ProposalInput } from "./provider";

export const PROPOSAL_LIMIT_CENTS = 10_000_000;
export const MAX_SUPPORTING_URL = 2048;
export const MAX_SUPPORTING_INFORMATION = 2000;

export function validSupportingUrl(value: string): boolean {
  if (value.length > MAX_SUPPORTING_URL || /\s/.test(value) || !/^https?:\/\//.test(value)) return false;
  try {
    const url = new URL(value);
    return !!url.hostname && !url.username && !url.password && (url.protocol === "http:" || url.protocol === "https:");
  } catch { return false; }
}
export function validateEvidence(input: ProposalEvidence): ProposalErrors {
  const errors: ProposalErrors = {};
  if (input.supportingUrl !== undefined && (typeof input.supportingUrl !== "string" || (input.supportingUrl.trim() !== "" && !validSupportingUrl(input.supportingUrl.trim())))) errors.supportingUrl = "supportingUrl";
  if (input.supportingInformation !== undefined && (typeof input.supportingInformation !== "string" || input.supportingInformation.trim().length > MAX_SUPPORTING_INFORMATION)) errors.supportingInformation = "supportingInformation";
  return errors;
}
export function normaliseEvidence(input: ProposalEvidence): ProposalEvidence | null {
  if (Object.keys(validateEvidence(input)).length) throw new Error("invalid_proposal_evidence");
  const supportingUrl = input.supportingUrl?.trim(), supportingInformation = input.supportingInformation?.trim();
  return supportingUrl || supportingInformation ? { ...(supportingUrl ? { supportingUrl } : {}), ...(supportingInformation ? { supportingInformation } : {}) } : null;
}

export function validateProposal(input: ProposalInput): ProposalErrors {
  const errors: ProposalErrors = validateEvidence(input);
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
  return { title: input.title.trim(), description: input.description.trim(), requestedCents: input.requestedCents, ...normaliseEvidence(input) };
}

export function splitProposalInput(input: ProposalInput) {
  const clean = normaliseProposal(input);
  return { proposal: { title: clean.title, description: clean.description, requestedCents: clean.requestedCents }, evidence: normaliseEvidence(clean) };
}
