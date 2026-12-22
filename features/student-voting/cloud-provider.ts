"use client";
import { authenticatedRequest } from "@/lib/backend/client";
import type { VotingProvider, VotingOverview, Ballot } from "./provider";
import { loadPublicVoting, castPublicVote } from "./public-client";
export function createCloudVotingProvider(): VotingProvider {
  return {
    load: round => authenticatedRequest<VotingOverview>(`/api/online/voting${round ? `?round=${encodeURIComponent(round)}` : ""}`),
    cast: (roundId, choices) => authenticatedRequest<Ballot>("/api/online/voting", { roundId, choices }),
    loadPublic: loadPublicVoting,
    castPublic: castPublicVote,
    async manage(action, roundId, configuration) { const result = await authenticatedRequest<{ roundId: string }>("/api/voting/rounds", { action, roundId, configuration }); return result.roundId; },
  };
}
