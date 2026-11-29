import { describe, expect, it } from "vitest";
import { calculateResults, validChoices, votingState } from "./logic";
import { decodeResults } from "./decode";
import type { VotingMethod, VotingRound } from "./provider";

export function round(method: VotingMethod = "single", budgetCents = 100): VotingRound {
  return { id: "round", title: "University round", method, status: "open", opensAt: 1000, closesAt: 2000, budgetCents,
    projectIds: ["a", "b", "c"], projects: ["a", "b", "c"].map(id => ({ id, title: id, description: "A published university project.", requestedCents: Math.max(budgetCents, 1) })) };
}
describe("ballot scoring and funding", () => {
  it.each([1_000_000, 2_000_000])("caps a sole supported project at its %s-cent request", requestedCents => {
    const input = round("single", 10_000_000);
    input.projects[0].requestedCents = requestedCents;
    const result = calculateResults(input, [{ choices: ["a"], castAt: 1500 }]);
    expect(result.rows[0]).toMatchObject({ projectId: "a", fundingCents: requestedCents });
    expect(result.rows.slice(1).every(row => row.fundingCents === 0)).toBe(true);
    expect(result.unallocatedCents).toBe(10_000_000 - requestedCents);
  });
  it("caps proportional shares after cent rounding and leaves excess unallocated", () => {
    const input = round("approval", 1000);
    input.projects[0].requestedCents = 100;
    input.projects[1].requestedCents = 200;
    const result = calculateResults(input, [{ choices: ["a", "b"], castAt: 1500 }, { choices: ["b"], castAt: 1501 }]);
    expect(result.rows.map(row => row.fundingCents)).toEqual([200, 100, 0]);
    expect(result.unallocatedCents).toBe(700);
  });
  it("applies request caps to existing results without mutating the stored snapshot", () => {
    const input = round("single", 1000);
    const oldResult = calculateResults(input, [{ choices: ["a"], castAt: 1500 }]);
    const original = structuredClone(oldResult);
    input.projects[0].requestedCents = 100;
    const decoded = decodeResults(input, { ...oldResult });
    expect(decoded.rows[0].fundingCents).toBe(100);
    expect(decoded.unallocatedCents).toBe(900);
    expect(oldResult).toEqual(original);
  });
  it("requires one project for single choice and unique eligible selections for approval", () => {
    expect(validChoices("single", ["a", "b"], ["a"])).toBe(true);
    expect(validChoices("single", ["a", "b"], ["a", "b"])).toBe(false);
    expect(validChoices("approval", ["a", "b"], ["a", "b"])).toBe(true);
    for (const choices of [[], ["a", "a"], ["unpublished"], [null], "a"]) expect(validChoices("approval", ["a", "b"], choices)).toBe(false);
  });
  it("requires every project exactly once for a ranked ballot", () => {
    expect(validChoices("ranked", ["a", "b", "c"], ["c", "a", "b"])).toBe(true);
    expect(validChoices("ranked", ["a", "b", "c"], ["c", "a"])).toBe(false);
    expect(validChoices("ranked", ["a", "b", "c"], ["a", "a", "c"])).toBe(false);
  });
  it("uses Borda N-to-one points and reconciles the complete budget", () => {
    const result = calculateResults(round("ranked", 600), [{ choices: ["c", "a", "b"], castAt: 1500 }]);
    expect(result.totalPoints).toBe(6);
    expect(result.rows).toEqual([{ projectId: "c", title: "c", points: 3, fundingCents: 300 }, { projectId: "a", title: "a", points: 2, fundingCents: 200 }, { projectId: "b", title: "b", points: 1, fundingCents: 100 }]);
  });
  it("counts one point per selected project for multiple-selection ballots", () => {
    const result = calculateResults(round("approval", 1000), [{ choices: ["a", "b"], castAt: 1500 }, { choices: ["b"], castAt: 1501 }]);
    expect(result.rows.map(row => [row.projectId, row.points, row.fundingCents])).toEqual([["b", 2, 667], ["a", 1, 333], ["c", 0, 0]]);
    expect(result.ballotCount).toBe(2);
  });
  it("uses stable project-ID ordering for equal leftover remainders", () => {
    const ballots = ["c", "b", "a"].map(id => ({ choices: [id], castAt: 1500 }));
    const result = calculateResults(round("single", 100), ballots);
    expect(result.rows.map(row => row.fundingCents)).toEqual([34, 33, 33]);
    expect(calculateResults(round("single", 100), [...ballots].reverse())).toEqual(result);
  });
  it("leaves all funds unallocated with zero ballots and rejects corrupt ballots", () => {
    const result = calculateResults(round("ranked", 10_000_000), []);
    expect(result.unallocatedCents).toBe(10_000_000);
    expect(result.rows.every(row => row.fundingCents === 0)).toBe(true);
    expect(() => calculateResults(round("single"), [{ choices: ["a", "a"], castAt: 1500 }])).toThrow("invalid_stored_ballot");
  });
  it("keeps exact cent totals across uneven points and varying budgets", () => {
    for (const budget of [0, 1, 2, 5, 99, 10_000_000]) {
      const result = calculateResults(round("ranked", budget), [{ choices: ["c", "b", "a"], castAt: 1500 }, { choices: ["b", "c", "a"], castAt: 1501 }]);
      expect(result.rows.reduce((sum, row) => sum + row.fundingCents, 0)).toBe(budget);
      expect(result.rows.every(row => Number.isInteger(row.fundingCents) && row.fundingCents >= 0)).toBe(true);
    }
  });
  it("respects scheduled start, exclusive deadline and permanent closed state", () => {
    expect(votingState(round(), 999)).toBe("scheduled");
    expect(votingState(round(), 1000)).toBe("open");
    expect(votingState(round(), 2000)).toBe("ended");
    expect(votingState({ ...round(), status: "closed" }, 1500)).toBe("closed");
  });
});
