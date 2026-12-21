import { describe, expect, it } from "vitest";
import { proposalRoundAction } from "./round-action";
import { decodeProposalRound } from "./round-groups";
import type { ProposalRound } from "./provider";
const round: ProposalRound = { id: "current", title: "Summer round", opensAt: 100, closesAt: 200, status: "open" };
describe("direct round navigation", () => {
  it("opens the exact published result for every role without sign-in", () => {
    for (const role of [undefined, "participant", "organiser"] as const) expect(proposalRoundAction({ ...round, status: "published" }, 300, role))
      .toEqual({ label: "results", href: { pathname: "/results", query: { round: "current" } } });
  });
  it("takes a university guest straight to sign-in while preserving the ballot", () => {
    expect(proposalRoundAction(round, 150)).toEqual({ label: "signIn", href: { pathname: "/sign-in", query: { role: "student", round: "current" } } });
    expect(proposalRoundAction(round, 150, "participant")).toEqual({ label: "vote", href: { pathname: "/voting", query: { round: "current" } } });
  });
  it("opens public ballots without sign-in and current organiser controls without an archive query", () => {
    expect(proposalRoundAction({ ...round, audience: "public" }, 150)?.href).toEqual({ pathname: "/public-voting", query: { round: "current" } });
    expect(proposalRoundAction(round, 150, "organiser", "current")).toEqual({ label: "manage", href: { pathname: "/voting" } });
  });
  it("does not offer results or ballots before opening, after closing, or before publication", () => {
    expect(proposalRoundAction({ ...round, status: "draft" }, 150)).toEqual({ label: "notOpen" });
    expect(proposalRoundAction(round, 99)).toEqual({ label: "scheduled" });
    expect(proposalRoundAction(round, 100)?.label).toBe("signIn");
    expect(proposalRoundAction(round, 200)).toEqual({ label: "pending" });
    expect(proposalRoundAction({ ...round, status: "closed" }, 150)).toEqual({ label: "pending" });
  });
  it("never invents destinations for unassigned, missing or deleting rounds", () => {
    expect(proposalRoundAction(undefined, 150)).toBeNull();
    expect(proposalRoundAction({ ...round, deletionPending: true }, 150)).toBeNull();
    expect(proposalRoundAction({ id: "legacy", title: "Old projects", opensAt: 10 }, 150)).toBeNull();
  });
  it("decodes only navigation metadata and rejects corrupt states and times", () => {
    expect(decodeProposalRound(round.id, { ...round, audience: "public", countedResults: { private: true } })).toEqual({ ...round, audience: "public" });
    for (const data of [{ status: ["open"] }, { status: "counted" }, { audience: "anyone" }, { closesAt: 100 }, { closesAt: "200" }]) {
      expect(() => decodeProposalRound(round.id, { ...round, ...data })).toThrow("invalid_proposal_round");
    }
  });
});
