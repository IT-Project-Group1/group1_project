import type { Proposal, ProposalProvider } from "@/features/project-proposals";
import type { VotingProvider } from "@/features/student-voting";

export interface ProjectOutcome {
  proposal: Proposal;
  roundTitle?: string;
  state: "pending" | "published" | "unavailable" | "unscoped" | "notIncluded";
  points?: number;
  fundingCents?: number;
}
export async function loadProjectOutcomes(proposals: Pick<ProposalProvider, "listMine">, voting: Pick<VotingProvider, "load">): Promise<ProjectOutcome[]> {
  const mine = await proposals.listMine();
  const rounds = new Map(await Promise.all([...new Set(mine.flatMap(proposal => proposal.votingRoundId ? [proposal.votingRoundId] : []))].map(async id => {
    try { return [id, await voting.load(id)] as const; } catch { return [id, null] as const; }
  })));
  return mine.map(proposal => {
    if (!proposal.votingRoundId) return { proposal, state: "unscoped" };
    const overview = rounds.get(proposal.votingRoundId);
    if (!overview?.round || overview.round.deletionPending) return { proposal, state: "unavailable" };
    const roundTitle = overview.round.title;
    if (overview.round.status !== "published" || !overview.results) return { proposal, roundTitle, state: "pending" };
    const result = overview.results.rows.find(row => row.projectId === proposal.id);
    return result ? { proposal, roundTitle, state: "published", points: result.points, fundingCents: result.fundingCents } : { proposal, roundTitle, state: "notIncluded" };
  });
}
