import type { VotingProvider } from "./provider";

/** Sandbox votes are stateless, quadratic, and refer to NGOs, not these student proposals. */
export function createApiVotingProvider(): VotingProvider {
  const unavailable = () => Promise.reject(new Error("student_voting_api_unavailable"));
  return { load: unavailable, cast: unavailable, loadPublic: unavailable, castPublic: unavailable, manage: unavailable };
}
