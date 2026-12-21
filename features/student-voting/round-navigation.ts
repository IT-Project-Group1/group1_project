import type { Proposal } from "@/features/project-proposals";
import { votingState } from "./logic";
import type { VotingRound, VotingRoundReference } from "./provider";

export function canShareVoting(round: VotingRound | null, now: number): boolean {
  return !!round && round.audience === "public" && !round.deletionPending && votingState(round, now) === "open";
}
export function roundReferences(rounds: VotingRound[], organiser: boolean, currentRoundId?: string): VotingRoundReference[] {
  return rounds.filter(round => organiser || (round.status === "published" && !round.deletionPending))
    .map(round => ({ id: round.id, title: round.title, status: round.status, opensAt: round.opensAt, ...(round.deletionPending ? { deletionPending: true } : {}) }))
    .sort((a, b) => Number(b.id === currentRoundId) - Number(a.id === currentRoundId) || b.opensAt - a.opensAt || a.id.localeCompare(b.id));
}
export function scopedRoundProposals(round: VotingRound, proposals: Proposal[]): Proposal[] {
  return proposals.filter(proposal => proposal.votingRoundId === round.id || (!proposal.votingRoundId && (round.includeLegacyProposals ?? true)));
}
export function isEmptyDraft(round: VotingRound | null, proposals: Proposal[], ready: boolean): boolean {
  return ready && !!round && round.status === "draft" && !round.deletionPending && round.projects.length === 0 && round.projectIds.length === 0 && scopedRoundProposals(round, proposals).length === 0;
}
