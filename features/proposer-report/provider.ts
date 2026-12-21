import type { Proposal, ProposalProvider } from "@/features/project-proposals";
import type { VotingProvider } from "@/features/student-voting";
import { rankResults } from "@/lib/result-ranking";

export interface ProjectOutcome {
  proposal: Proposal;
  roundTitle?: string;
  roundOpensAt?: number;
  currentRound?: boolean;
  state: "pending" | "published" | "unavailable" | "unscoped" | "notIncluded";
  points?: number;
  fundingCents?: number;
  rank?: number | null;
  tied?: boolean;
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
    const metadata = { roundTitle: overview.round.title, roundOpensAt: overview.round.opensAt, currentRound: overview.currentRoundId === overview.round.id };
    if (overview.round.status !== "published" || !overview.results) return { proposal, ...metadata, state: "pending" };
    const result = rankResults(overview.results).find(row => row.projectId === proposal.id);
    return result ? { proposal, ...metadata, state: "published", points: result.points, fundingCents: result.fundingCents, rank: result.rank, tied: result.tied } : { proposal, ...metadata, state: "notIncluded" };
  });
}

export interface OutcomeRoundGroup { id: string; title?: string; rows: ProjectOutcome[]; opensAt: number; current: boolean; }
/** Use round identity, preserving separate rounds even when their titles match. */
export function groupProjectOutcomes(outcomes: ProjectOutcome[]): OutcomeRoundGroup[] {
  const groups = new Map<string, OutcomeRoundGroup>();
  for (const row of outcomes) {
    const id = row.proposal.votingRoundId ?? "";
    const group = groups.get(id) ?? { id, title: row.roundTitle, rows: [], opensAt: row.roundOpensAt ?? 0, current: row.currentRound === true };
    group.rows.push(row); groups.set(id, group);
  }
  return [...groups.values()].sort((a, b) => Number(b.current) - Number(a.current) || Number(!!b.id) - Number(!!a.id) || b.opensAt - a.opensAt || a.id.localeCompare(b.id))
    .map(group => ({ ...group, rows: [...group.rows].sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.proposal.id.localeCompare(b.proposal.id)) }));
}
