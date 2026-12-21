import type { Ballot, RoundConfiguration, VotingMethod, VotingResults, VotingRound } from "./provider";
import { allocationBudgetError } from "@/lib/allocation-budget";

export function isVotingMethod(value: unknown): value is VotingMethod { return value === "single" || value === "approval" || value === "ranked"; }
export function validConfiguration(value: RoundConfiguration) {
  return typeof value.title === "string" && value.title.trim().length >= 3 && value.title.trim().length <= 120 && isVotingMethod(value.method)
    && (value.proposalSource === undefined || value.proposalSource === "students" || value.proposalSource === "organisers")
    && (value.audience === undefined || value.audience === "university" || value.audience === "public")
    && (value.audience !== "public" || value.proposalSource !== "students")
    && (value.proposalBrief === undefined || (typeof value.proposalBrief === "string" && value.proposalBrief.trim().length <= 2000));
}
export function validChoices(method: VotingMethod, projectIds: string[], choices: unknown): choices is string[] {
  return Array.isArray(choices) && choices.length > 0 && choices.length <= projectIds.length
    && choices.every((id: unknown) => typeof id === "string" && projectIds.includes(id))
    && new Set(choices).size === choices.length
    && (method !== "single" || choices.length === 1)
    && (method !== "ranked" || choices.length === projectIds.length);
}
export function votingState(round: VotingRound | null, now: number) {
  if (!round) return "unconfigured";
  if (round.status !== "open") return round.status;
  if (now < round.opensAt) return "scheduled";
  return now >= round.closesAt ? "ended" : "open";
}
export function capFundingToRequests(round: VotingRound, results: VotingResults): VotingResults {
  const requests = new Map(round.projects.map(project => {
    if (!Number.isSafeInteger(project.requestedCents) || project.requestedCents <= 0) throw new Error("invalid_project_request");
    return [project.id, project.requestedCents] as const;
  }));
  const rows = results.rows.map(row => {
    const requested = requests.get(row.projectId);
    if (requested === undefined) throw new Error("invalid_result_project");
    return { ...row, fundingCents: Math.min(row.fundingCents, requested) };
  });
  const error = allocationBudgetError(rows.map(row => row.fundingCents), round.budgetCents);
  if (error) throw new Error(error === "budget-exceeded" ? "allocation_exceeds_budget" : "invalid_allocation_amount");
  return { ...results, rows, unallocatedCents: round.budgetCents - rows.reduce((sum, row) => sum + row.fundingCents, 0) };
}
export function calculateResults(round: VotingRound, ballots: Ballot[]): VotingResults {
  if (!Number.isSafeInteger(round.budgetCents) || round.budgetCents < 0) throw new Error("invalid_voting_budget");
  const points = new Map(round.projectIds.map(id => [id, 0]));
  for (const ballot of ballots) {
    if (!validChoices(round.method, round.projectIds, ballot.choices)) throw new Error("invalid_stored_ballot");
    ballot.choices.forEach((id, rank) => points.set(id, points.get(id)! + (round.method === "ranked" ? round.projectIds.length - rank : 1)));
  }
  const totalPoints = [...points.values()].reduce((sum, value) => sum + value, 0);
  const rows = round.projects.map(project => ({ projectId: project.id, title: project.title, points: points.get(project.id) ?? 0, fundingCents: 0 }));
  if (totalPoints > 0) {
    const total = BigInt(totalPoints), budget = BigInt(round.budgetCents);
    for (const row of rows) row.fundingCents = Number(budget * BigInt(row.points) / total);
    let remaining = round.budgetCents - rows.reduce((sum, row) => sum + row.fundingCents, 0);
    const priority = [...rows].sort((a, b) => {
      const difference = budget * BigInt(b.points) % total - budget * BigInt(a.points) % total;
      return difference === BigInt(0) ? (a.projectId < b.projectId ? -1 : a.projectId > b.projectId ? 1 : 0) : difference > BigInt(0) ? 1 : -1;
    });
    for (const row of priority) { if (remaining <= 0) break; row.fundingCents++; remaining--; }
  }
  rows.sort((a, b) => b.points - a.points || (a.projectId < b.projectId ? -1 : a.projectId > b.projectId ? 1 : 0));
  return capFundingToRequests(round, { roundId: round.id, ballotCount: ballots.length, totalPoints, budgetCents: round.budgetCents,
    unallocatedCents: totalPoints === 0 ? round.budgetCents : 0, rows });
}

export class VotingError extends Error {
  readonly code: string;
  constructor(code: string) { super(code); this.name = "VotingError"; this.code = code; }
}
