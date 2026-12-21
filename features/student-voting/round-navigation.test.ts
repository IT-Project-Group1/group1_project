import { describe, expect, it } from "vitest";
import { canShareVoting, isEmptyDraft, roundReferences } from "./round-navigation";
import type { VotingRound } from "./provider";
const round: VotingRound = { id: "current", title: "Community round", audience: "public", proposalSource: "organisers", status: "open", method: "single", opensAt: 100, closesAt: 200, projectIds: [], projects: [], budgetCents: 10000 };
describe("round catalogue and sharing", () => {
  it("shares only an actually open public ballot", () => {
    expect(canShareVoting(round, 100)).toBe(true);
    expect(canShareVoting(round, 199)).toBe(true);
    for (const status of ["draft", "closed", "published"] as const) expect(canShareVoting({ ...round, status }, 150)).toBe(false);
    expect(canShareVoting(round, 99)).toBe(false); expect(canShareVoting(round, 200)).toBe(false);
    expect(canShareVoting({ ...round, audience: "university" }, 150)).toBe(false);
    expect(canShareVoting({ ...round, deletionPending: true }, 150)).toBe(false);
    expect(canShareVoting(null, 150)).toBe(false);
  });
  it("lists all organiser rounds by identity, current first, including closed and draft rounds", () => {
    const records = [{ ...round, id: "old", status: "published" as const, opensAt: 50 }, { ...round, id: "draft", status: "draft" as const, opensAt: 1 }, { ...round, id: "closed", status: "closed" as const, opensAt: 150 }, round];
    const refs = roundReferences(records, true, "current");
    expect(refs.map(ref => ref.id)).toEqual(["current", "closed", "old", "draft"]);
    expect(refs.every(ref => ref.title === "Community round")).toBe(true);
    expect(refs[0]).not.toHaveProperty("projects"); expect(refs[0]).not.toHaveProperty("budgetCents");
    expect(records[0].id).toBe("old");
  });
  it("public result selection excludes unpublished and deleting rounds", () => {
    expect(roundReferences([round, { ...round, id: "published", status: "published" }, { ...round, id: "deleting", status: "published", deletionPending: true }], false).map(ref => ref.id)).toEqual(["published"]);
  });
  it("offers empty-draft deletion only after proposals are loaded and the current scope is empty", () => {
    const draft = { ...round, status: "draft" as const, includeLegacyProposals: false };
    expect(isEmptyDraft(draft, [], false)).toBe(false); expect(isEmptyDraft(draft, [], true)).toBe(true);
    expect(isEmptyDraft(round, [], true)).toBe(false);
    const project = { id: "project", title: "A student project", description: "Project for the community.", requestedCents: 100, status: "submitted" as const, votingRoundId: "current" };
    expect(isEmptyDraft(draft, [project], true)).toBe(false);
    expect(isEmptyDraft(draft, [{ ...project, votingRoundId: "other" }], true)).toBe(true);
    expect(isEmptyDraft({ ...draft, includeLegacyProposals: true }, [{ ...project, votingRoundId: undefined }], true)).toBe(false);
  });
});
