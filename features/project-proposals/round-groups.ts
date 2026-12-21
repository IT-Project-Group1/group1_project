import type { Proposal, ProposalRound } from "./provider";

export interface ProposalRoundGroup { id: string; title: string | null; proposals: Proposal[]; round?: ProposalRound; }

export function decodeProposalRound(id: string, value: Record<string, unknown>): ProposalRound {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id) || typeof value.title !== "string" || value.title.trim().length < 3 || value.title.length > 120
    || !Number.isSafeInteger(value.opensAt) || (value.opensAt as number) < 1
    || (value.deletionPending !== undefined && typeof value.deletionPending !== "boolean")
    || (value.status !== undefined && (typeof value.status !== "string" || !["draft", "open", "closed", "published"].includes(value.status)))
    || (value.closesAt !== undefined && (!Number.isSafeInteger(value.closesAt) || (value.closesAt as number) <= (value.opensAt as number)))
    || (value.audience !== undefined && value.audience !== "university" && value.audience !== "public")) throw new Error("invalid_proposal_round");
  return { id, title: value.title, opensAt: value.opensAt as number, ...(value.deletionPending === true ? { deletionPending: true } : {}),
    ...(value.status !== undefined ? { status: value.status as ProposalRound["status"] } : {}),
    ...(value.closesAt !== undefined ? { closesAt: value.closesAt as number } : {}),
    ...(value.audience !== undefined ? { audience: value.audience as ProposalRound["audience"] } : {}) };
}

/** Group by round identity, never by title or by a project's review decision. */
export function groupPublishedProposals(proposals: Proposal[], rounds: ProposalRound[], currentRoundId?: string): ProposalRoundGroup[] {
  const grouped = new Map<string, Proposal[]>(), other: Proposal[] = [];
  const catalogue = new Map(rounds.map(round => [round.id, round]));
  for (const proposal of proposals) {
    if (proposal.status !== "published") continue;
    const round = proposal.votingRoundId ? catalogue.get(proposal.votingRoundId) : undefined;
    if (round?.deletionPending) continue;
    if (!round) { other.push(proposal); continue; }
    const rows = grouped.get(round.id) ?? []; rows.push(proposal); grouped.set(round.id, rows);
  }
  const groups = rounds.filter(round => grouped.has(round.id)).sort((a, b) =>
    Number(b.id === currentRoundId) - Number(a.id === currentRoundId) || b.opensAt - a.opensAt || a.id.localeCompare(b.id))
    .map(round => ({ id: round.id, title: round.title, proposals: grouped.get(round.id)!, round }));
  return [...groups, ...(other.length ? [{ id: "", title: null, proposals: other }] : [])];
}
