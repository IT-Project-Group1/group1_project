import { isVotingMethod, validChoices } from "./logic";
import type { Ballot, VotingRound } from "./provider";

export function decodeRound(id: string, data: Record<string, unknown>): VotingRound {
  const round = { ...data, id } as unknown as VotingRound;
  if (!isVotingMethod(round.method) || !["draft", "open", "closed", "published"].includes(round.status)
    || (round.proposalBrief !== undefined && (typeof round.proposalBrief !== "string" || round.proposalBrief.length > 2000))
    || (round.manualVoting !== undefined && typeof round.manualVoting !== "boolean")
    || (round.includeLegacyProposals !== undefined && typeof round.includeLegacyProposals !== "boolean")
    || typeof round.title !== "string" || !Number.isSafeInteger(round.opensAt) || !Number.isSafeInteger(round.closesAt)
    || round.opensAt >= round.closesAt || !Number.isSafeInteger(round.budgetCents) || round.budgetCents < 0
    || !Array.isArray(round.projectIds) || !round.projectIds.every(value => typeof value === "string")
    || new Set(round.projectIds).size !== round.projectIds.length || !Array.isArray(round.projects)
    || round.projects.length !== round.projectIds.length
    || !round.projects.every((project, index) => project.id === round.projectIds[index] && typeof project.title === "string"
      && typeof project.description === "string" && Number.isSafeInteger(project.requestedCents) && project.requestedCents > 0)) throw new Error("invalid_voting_round");
  return round;
}
export function decodeBallot(round: VotingRound, data: Record<string, unknown>): Ballot {
  const stamp = data.castAt;
  const castAt = typeof stamp === "number" ? stamp : stamp && typeof stamp === "object" && "toMillis" in stamp && typeof stamp.toMillis === "function" ? (stamp.toMillis as () => number)() : NaN;
  if (!Number.isFinite(castAt) || !validChoices(round.method, round.projectIds, data.choices)) throw new Error("invalid_stored_ballot");
  return { choices: [...data.choices], castAt };
}
