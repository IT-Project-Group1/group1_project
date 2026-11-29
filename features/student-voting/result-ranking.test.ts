import { describe, expect, it } from "vitest";
import { rankResults } from "./result-ranking";
import type { VotingResults } from "./provider";

function results(scores: number[], ballotCount = 10): VotingResults {
  return { roundId: "test", ballotCount, budgetCents: 10000, unallocatedCents: 0,
    totalPoints: scores.reduce((a,b) => a+b,0), rows: scores.map((points,index) => ({ projectId: String(index), title: `Project ${index}`, points, fundingCents: index + 100 })) };
}
describe("published result places", () => {
  it("ranks by points without changing stored rows or funding amounts", () => {
    const source = results([2, 8, 5]), before = structuredClone(source);
    expect(rankResults(source).map(row => [row.projectId, row.rank, row.fundingCents])).toEqual([["1",1,101],["2",2,102],["0",3,100]]);
    expect(source).toEqual(before);
  });
  it("gives equal scores a shared competition rank instead of breaking ties by ID", () => {
    const ranked = rankResults(results([8,8,5,3,3]));
    expect(ranked.map(row => row.rank)).toEqual([1,1,3,4,4]);
    expect(ranked.map(row => row.tied)).toEqual([true,true,false,true,true]);
  });
  it("includes every project tied in the top three places", () => {
    expect(rankResults(results([10,8,5,5,5,1])).filter(row => row.rank !== null && row.rank <= 3)).toHaveLength(5);
  });
  it.each([0,5])("does not show zero-point winners with %s ballots", ballotCount => {
    expect(rankResults(results([0,0,0],ballotCount)).every(row => row.rank === null && row.share === 0)).toBe(true);
  });
  it("does not label results as winners when no ballots exist", () => {
    expect(rankResults(results([3,2],0)).every(row => row.rank === null)).toBe(true);
  });
  it("uses a share of points for approval and ranked results, not a share of voters", () => {
    expect(rankResults(results([6,3,1])).map(row => row.share)).toEqual([0.6,0.3,0.1]);
  });
});
