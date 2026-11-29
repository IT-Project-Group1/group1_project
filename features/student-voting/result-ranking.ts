import type { ResultRow, VotingResults } from "./provider";

export interface RankedResult extends ResultRow { rank: number | null; tied: boolean; share: number; }

/** Equal scores share a place; zero-point entries never appear as winners. */
export function rankResults(results: VotingResults): RankedResult[] {
  const rows = [...results.rows].sort((a, b) => b.points - a.points || a.projectId.localeCompare(b.projectId));
  const counts = new Map<number, number>();
  for (const row of rows) counts.set(row.points, (counts.get(row.points) ?? 0) + 1);
  let rank = 0;
  return rows.map((row, index) => {
    if (index === 0 || row.points !== rows[index - 1].points) rank = index + 1;
    return { ...row, rank: results.ballotCount > 0 && row.points > 0 ? rank : null,
      tied: (counts.get(row.points) ?? 0) > 1, share: results.totalPoints > 0 ? row.points / results.totalPoints : 0 };
  });
}
