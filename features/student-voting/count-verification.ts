import type { VotingResults } from "./provider";

/** Reconciles the stored aggregate; does not expose or independently audit individual ballots. */
export function verifyCount(results: VotingResults) {
  const allocatedCents = results.rows.reduce((sum, row) => sum + row.fundingCents, 0);
  const projectPoints = results.rows.reduce((sum, row) => sum + row.points, 0);
  const amounts = [results.ballotCount, results.totalPoints, results.budgetCents, results.unallocatedCents, allocatedCents, projectPoints, ...results.rows.flatMap(row => [row.points, row.fundingCents])];
  const validNumbers = amounts.every(value => Number.isSafeInteger(value) && value >= 0);
  const pointsMatch = validNumbers && projectPoints === results.totalPoints;
  const budgetMatches = validNumbers && allocatedCents <= results.budgetCents && allocatedCents + results.unallocatedCents === results.budgetCents;
  return { allocatedCents, projectPoints, pointsMatch, budgetMatches, matches: pointsMatch && budgetMatches };
}
