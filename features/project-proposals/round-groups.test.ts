import { describe, expect, it, vi } from "vitest";
import { decodeProposalRound, groupPublishedProposals } from "./round-groups";
import { createFixtureProposalProvider } from "./fixture-provider";
import { createApiProposalProvider } from "./api-provider";
import type { Proposal, ProposalRound } from "./provider";

const project = (id: string, votingRoundId?: string, status: Proposal["status"] = "published"): Proposal => ({
  id, votingRoundId, status, title: "A student project", description: "A project for the university community.", requestedCents: 100000,
});
const rounds: ProposalRound[] = [
  { id: "old", title: "Summer projects", opensAt: 10 },
  { id: "current", title: "Summer projects", opensAt: 20 },
  { id: "newer", title: "Winter projects", opensAt: 30 },
];

describe("published projects grouped by funding round", () => {
  it("keeps equally named rounds separate, current first, then newest first, preserving project order", () => {
    const proposals = [project("a", "old"), project("b", "current"), project("c", "newer"), project("d", "old")];
    const groups = groupPublishedProposals(proposals, rounds, "current");
    expect(groups.map(group => group.id)).toEqual(["current", "newer", "old"]);
    expect(groups.map(group => group.title)).toEqual(["Summer projects", "Winter projects", "Summer projects"]);
    expect(groups[2].proposals.map(proposal => proposal.id)).toEqual(["a", "d"]);
    expect(proposals.map(proposal => proposal.id)).toEqual(["a", "b", "c", "d"]);
    expect(rounds.map(round => round.id)).toEqual(["old", "current", "newer"]);
  });
  it("never includes review decisions or empty rounds, even with organiser data", () => {
    expect(groupPublishedProposals([
      project("a", "old", "submitted"), project("b", "current", "shortlisted"), project("c", "newer", "rejected"),
    ], rounds)).toEqual([]);
  });
  it("labels legacy and unknown-round projects separately without guessing a round title", () => {
    const groups = groupPublishedProposals([project("legacy"), project("unknown", "missing"), project("known", "old")], rounds);
    expect(groups.map(group => group.title)).toEqual(["Summer projects", null]);
    expect(groups[1].proposals.map(proposal => proposal.id)).toEqual(["legacy", "unknown"]);
  });
  it("hides proposals belonging to a round being deleted", () => {
    expect(groupPublishedProposals([project("a", "old")], [{ ...rounds[0], deletionPending: true }])).toEqual([]);
  });
  it("uses deterministic ordering when round dates match", () => {
    const sameTime = [{ ...rounds[0], opensAt: 20 }, rounds[1]];
    expect(groupPublishedProposals([project("a", "old"), project("b", "current")], sameTime).map(group => group.id)).toEqual(["current", "old"]);
  });
  it("decodes only catalogue fields and rejects malformed persisted data", () => {
    expect(decodeProposalRound("round", { title: "Summer projects", opensAt: 10, creatorUid: "private", results: {} }))
      .toEqual({ id: "round", title: "Summer projects", opensAt: 10 });
    for (const value of [{ title: " ", opensAt: 10 }, { title: "Summer projects", opensAt: "10" }, { title: "Summer projects", opensAt: 0 }, { title: "Summer projects", opensAt: 10, deletionPending: "yes" }]) {
      expect(() => decodeProposalRound("round", value)).toThrow("invalid_proposal_round");
    }
    expect(() => decodeProposalRound("bad/id", { title: "Summer projects", opensAt: 10 })).toThrow("invalid_proposal_round");
  });
  it("provides isolated offline round metadata and starts empty by default", () => {
    const seed = structuredClone(rounds), next = vi.fn();
    const provider = createFixtureProposalProvider([], () => null, () => "students", seed);
    seed[0].title = "Changed seed";
    provider.watchRounds(next, vi.fn())();
    const received = next.mock.calls[0][0] as ProposalRound[];
    expect(received).toEqual(rounds);
    received[0].title = "Changed subscriber";
    provider.watchRounds(next, vi.fn())();
    expect(next.mock.calls[1][0]).toEqual(rounds);
    createFixtureProposalProvider().watchRounds(next, vi.fn())();
    expect(next).toHaveBeenLastCalledWith([]);
  });
  it("reports unsupported sandbox round data instead of inventing an endpoint", () => {
    const next = vi.fn(), error = vi.fn();
    createApiProposalProvider().watchRounds(next, error)();
    expect(next).not.toHaveBeenCalled(); expect(error).toHaveBeenCalledOnce();
  });
});
