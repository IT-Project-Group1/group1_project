import { describe, expect, it, vi } from "vitest";
import { loadProjectOutcomes } from "./provider";
import type { Proposal } from "@/features/project-proposals";
import type { VotingOverview } from "@/features/student-voting";

const project: Proposal = { id: "a", title: "Community project", description: "A student project for the community.", requestedCents: 10000, status: "published", votingRoundId: "round" };
const overview: VotingOverview = { round: { id: "round", title: "Summer", status: "published", method: "single", opensAt: 1, closesAt: 2, budgetCents: 100000, projectIds: ["a"], projects: [project] }, results: { roundId: "round", ballotCount: 1, totalPoints: 1, budgetCents: 100000, unallocatedCents: 90000, rows: [{ projectId: "a", title: project.title, points: 1, fundingCents: 10000 }] }, ballot: null, rounds: [], history: [] };
describe("proposer outcome reporting", () => {
  it("loads each round once and matches results by project identity", async () => {
    const load = vi.fn().mockResolvedValue(overview);
    const rows = await loadProjectOutcomes({ listMine: () => Promise.resolve([project, { ...project, id: "b", title: project.title }]) }, { load });
    expect(load).toHaveBeenCalledOnce(); expect(load).toHaveBeenCalledWith("round");
    expect(rows[0]).toMatchObject({ state: "published", roundTitle: "Summer", points: 1, fundingCents: 10000 });
    expect(rows[1].state).toBe("notIncluded");
  });
  it("does not reveal private counted results before publication", async () => {
    const rows = await loadProjectOutcomes({ listMine: () => Promise.resolve([project]) }, { load: () => Promise.resolve({ ...overview, round: { ...overview.round!, status: "closed" }, results: null, countedResults: overview.results }) });
    expect(rows[0]).toEqual({ proposal: project, roundTitle: "Summer", state: "pending" });
    expect(rows[0]).not.toHaveProperty("points"); expect(rows[0]).not.toHaveProperty("fundingCents");
  });
  it("handles missing rounds and unscoped legacy projects without failing every outcome", async () => {
    const rows = await loadProjectOutcomes({ listMine: () => Promise.resolve([project, { ...project, id: "legacy", votingRoundId: undefined }]) }, { load: () => Promise.reject(new Error("round-not-found")) });
    expect(rows.map(row => row.state)).toEqual(["unavailable", "unscoped"]);
  });
});
