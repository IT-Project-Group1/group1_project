import type { ProposalProvider } from "./provider";

/** Missing in the supplied contract. Fail explicitly instead of inventing endpoints. */
export function createApiProposalProvider(): ProposalProvider {
  const unavailable = () => Promise.reject(new Error("proposal_api_unavailable"));
  return { source: "api", list: unavailable, listMine: unavailable, submit: unavailable, imageBytes: unavailable, evidence: unavailable, evidenceBytes: unavailable, review: unavailable, publish: unavailable, watch(_next, error) { error(); return () => {}; }, watchRounds(_next, error) { error(); return () => {}; } };
}
