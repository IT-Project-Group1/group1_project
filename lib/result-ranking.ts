import type { VotingResults } from "@/features/student-voting";

export interface RankedResult {
  projectId: string; title: string; points: number; fundingCents: number;
  rank: number | null; tied: boolean; share: number;
}

/** Shared competition ranking: equal scores share a place; zero points have no place. */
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
