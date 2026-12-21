import { describe, expect, it } from "vitest";
import { verifyCount } from "./count-verification";
import { calculateResults, capFundingToRequests } from "./logic";
import type { VotingRound } from "./provider";

const round: VotingRound = { id: "round", title: "Funding round", status: "closed", method: "single", opensAt: 1, closesAt: 2, budgetCents: 10000000, projectIds: ["a", "b"], projects: [{ id: "a", title: "First project", description: "Project description", requestedCents: 1000000 }, { id: "b", title: "Second project", description: "Another project", requestedCents: 2000000 }] };
describe("count summary reconciliation", () => {
  it("guards the actual capped allocation path against over-budget totals without mutating input", () => {
    const adjusted = { ...round, budgetCents: 100 };
    const results = calculateResults(adjusted, [{ choices: ["a"], castAt: 1 }, { choices: ["b"], castAt: 1 }]);
    const excessive = { ...results, rows: results.rows.map(row => ({ ...row, fundingCents: 60 })) };
    expect(() => capFundingToRequests(adjusted, excessive)).toThrow("allocation_exceeds_budget");
    expect(excessive.rows.map(row => row.fundingCents)).toEqual([60, 60]);
  });
  it("reconciles capped allocations and keeps ballot counts separate from points for each method", () => {
    for (const method of ["single", "approval", "ranked"] as const) {
      const results = calculateResults({ ...round, method }, [{ choices: method === "single" ? ["a"] : ["a", "b"], castAt: 1 }]);
      expect(verifyCount(results)).toMatchObject({ matches: true, pointsMatch: true, budgetMatches: true });
      expect(verifyCount(results).allocatedCents + results.unallocatedCents).toBe(round.budgetCents);
      expect(results.ballotCount).toBe(1);
      expect(results.totalPoints).toBe(method === "single" ? 1 : method === "approval" ? 2 : 3);
    }
  });
  it("flags inconsistent point totals, overspending and invalid numbers", () => {
    const results = calculateResults(round, [{ choices: ["a"], castAt: 1 }]);
    expect(verifyCount({ ...results, totalPoints: 100 }).pointsMatch).toBe(false);
    expect(verifyCount({ ...results, unallocatedCents: round.budgetCents }).budgetMatches).toBe(false);
    expect(verifyCount({ ...results, ballotCount: NaN }).matches).toBe(false);
    expect(verifyCount({ ...results, rows: results.rows.map(row => ({ ...row, fundingCents: -1 })) }).matches).toBe(false);
  });
  it("reconciles an empty round without allocating money", () => {
    expect(verifyCount(calculateResults(round, []))).toMatchObject({ matches: true, allocatedCents: 0, projectPoints: 0 });
  });
});
