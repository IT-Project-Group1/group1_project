import { describe, expect, it } from "vitest";
import type { AccountSession } from "@/lib/account";
import { createFixtureVotingProvider } from "./fixture-provider";
import { createApiVotingProvider } from "./api-provider";
import type { VotingMethod } from "./provider";

const owner: AccountSession = { id: "owner", firstName: "Test", lastName: "Owner", email: "owner@organisors.uibk.ac.at", role: "organiser" };
const student: AccountSession = { ...owner, id: "student", email: "student@student.uibk.ac.at", role: "participant" };
function setup() {
  let account: AccountSession | null = owner, time = 1500;
  const projects = ["a", "b", "c"].map(id => ({ id, title: id, description: "University project.", requestedCents: 100 }));
  const provider = createFixtureVotingProvider({ account: () => account, now: () => time,
    schedule: () => ({ proposalOpensAt: 100, proposalClosesAt: 1000, votingOpensAt: 1000, votingClosesAt: 2000, submissionsEnabled: false }), projects: () => projects });
  return { provider, projects, account: (value: AccountSession | null) => { account = value; }, time: (value: number) => { time = value; } };
}
describe("one final student ballot per configurable round", () => {
  it("exposes a separate all-round catalogue to organisers and only published choices to students", async () => {
    const s = setup(), first = await s.provider.manage("create", undefined, { title: "Earlier round", method: "single" });
    await s.provider.manage("open", first); await s.provider.manage("close", first); await s.provider.manage("count", first); await s.provider.manage("publish", first);
    const second = await s.provider.manage("create", undefined, { title: "New round", method: "approval" });
    expect((await s.provider.load()).rounds.map(ref => ref.id)).toEqual([second, first]);
    s.account(student); expect((await s.provider.load()).rounds.map(ref => ref.id)).toEqual([first]);
    expect((await s.provider.load(first)).results).not.toBeNull();
    s.account(owner); expect((await s.provider.load(second)).round?.status).toBe("draft");
  });
  it.each(["single", "approval", "ranked"] as const)("supports public %s voting without accounts and publishes only after review", async method => {
    const s = setup();
    const id = await s.provider.manage("create", undefined, { title: "Open community round", method, audience: "public" });
    expect((await s.provider.load()).round).toMatchObject({ audience: "public", proposalSource: "organisers" });
    await s.provider.manage("open", id); s.account(null);
    const choices = method === "single" ? ["a"] : method === "approval" ? ["a", "b"] : ["b", "a", "c"];
    await s.provider.castPublic(id, choices);
    expect((await s.provider.loadPublic(id)).ballot?.choices).toEqual(choices);
    await expect(s.provider.castPublic(id, choices)).rejects.toMatchObject({ code: "already-voted" });
    s.account(student);
    await expect(s.provider.cast(id, choices)).rejects.toMatchObject({ code: "public-voting-required" });
    await expect(s.provider.castPublic(id, choices)).rejects.toMatchObject({ code: "already-voted" });
    s.account(owner); await s.provider.manage("close", id); await s.provider.manage("count", id);
    expect((await s.provider.loadPublic(id)).results).toBeNull();
    await s.provider.manage("publish", id); s.account(null);
    expect((await s.provider.loadPublic(id)).results?.ballotCount).toBe(1);
  });
  it("refuses public access to university rounds and unavailable sandbox endpoints", async () => {
    const s = setup(), id = await s.provider.manage("create", undefined, { title: "University only", method: "single" });
    await expect(s.provider.loadPublic(id)).rejects.toMatchObject({ code: "public-round-required" });
    await expect(s.provider.castPublic(id, ["a"])).rejects.toMatchObject({ code: "public-round-required" });
    await expect(createApiVotingProvider().loadPublic(id)).rejects.toThrow("student_voting_api_unavailable");
    await expect(createApiVotingProvider().castPublic(id, ["a"])).rejects.toThrow("student_voting_api_unavailable");
  });
  it("lets only an organiser remove an empty draft and create a fresh round", async () => {
    const s = setup(); s.projects.splice(0);
    const id = await s.provider.manage("create", undefined, { title: "Empty draft", method: "single" });
    s.account(student);
    await expect(s.provider.manage("delete-empty", id)).rejects.toMatchObject({ code: "organiser-required" });
    s.account(owner); await s.provider.manage("delete-empty", id);
    expect((await s.provider.load()).round).toBeNull();
    await expect(s.provider.manage("create", undefined, { title: "Fresh round", method: "ranked" })).resolves.not.toBe(id);
  });
  it("refuses cancelling rounds with projects or after voting starts", async () => {
    const s = setup(), id = await s.provider.manage("create", undefined, { title: "Existing proposals", method: "single" });
    await expect(s.provider.manage("delete-empty", id)).rejects.toMatchObject({ code: "round-not-empty" });
    await s.provider.manage("open", id);
    await expect(s.provider.manage("delete-empty", id)).rejects.toMatchObject({ code: "empty-draft-only" });
  });
  it("lets only organisers delete older published rounds and preserves the current round", async () => {
    const s = setup();
    const first = await s.provider.manage("create", undefined, { title: "First round", method: "single" });
    await expect(s.provider.manage("delete", first)).rejects.toMatchObject({ code: "cannot-delete-current-round" });
    await s.provider.manage("open", first); await s.provider.manage("close", first); await s.provider.manage("count", first); await s.provider.manage("publish", first);
    const second = await s.provider.manage("create", undefined, { title: "Second round", method: "single" });
    s.account(student);
    await expect(s.provider.manage("delete", first)).rejects.toMatchObject({ code: "organiser-required" });
    s.account(owner); await s.provider.manage("delete", first);
    expect((await s.provider.load()).round?.id).toBe(second);
    expect((await s.provider.load()).history).toEqual([]);
    await s.provider.manage("open", second); await s.provider.manage("close", second); await s.provider.manage("count", second); await s.provider.manage("publish", second);
    expect(await s.provider.manage("create", undefined, { title: "Third round", method: "single" })).not.toBe(second);
  });
  it("allows deleting the sole published round and starting fresh", async () => {
    const s = setup();
    const id = await s.provider.manage("create", undefined, { title: "Completed round", method: "single" });
    await s.provider.manage("open", id); await s.provider.manage("close", id); await s.provider.manage("count", id); await s.provider.manage("publish", id);
    await s.provider.manage("delete", id);
    expect(await s.provider.load()).toMatchObject({ round: null, history: [] });
    expect(await s.provider.manage("create", undefined, { title: "Fresh round", method: "single" })).not.toBe(id);
  });
  it("keeps temporary demo proposals explicit, idempotent and organiser-only", async () => {
    let account: AccountSession = owner, enabled = false;
    const provider = createFixtureVotingProvider({ account: () => account, now: () => 1500, projects: () => [],
      schedule: () => ({ proposalMode: "manual", proposalOpensAt: 1, proposalClosesAt: 253402300799999, votingOpensAt: null, votingClosesAt: null, submissionsEnabled: enabled }) });
    const id = await provider.manage("create", undefined, { title: "Demo test round", method: "approval" });
    await expect(provider.manage("demo-proposals", id)).rejects.toMatchObject({ code: "demo-submissions-closed" });
    enabled = true;
    account = student;
    await expect(provider.manage("demo-proposals", id)).rejects.toMatchObject({ code: "organiser-required" });
    account = owner;
    await provider.manage("demo-proposals", id);
    await provider.manage("demo-proposals", id);
    enabled = false;
    await provider.manage("open", id);
    const round = (await provider.load()).round!;
    expect(round.projects).toHaveLength(4);
    account = student;
    await provider.cast(id, [round.projectIds[0]]);
    expect((await provider.load()).ballot?.choices).toEqual([round.projectIds[0]]);
  });
  it("withholds results and history until organiser publication, including after voting closes", async () => {
    const s = setup();
    const id = await s.provider.manage("create", undefined, { title: "Student results", method: "single" });
    await s.provider.manage("open", id);
    s.account(student);
    await s.provider.cast(id, ["a"]);
    s.account(owner);
    await s.provider.manage("close", id);
    await expect(s.provider.manage("publish", id)).rejects.toMatchObject({ code: "count-before-publishing" });
    await s.provider.manage("count", id);
    const count = (await s.provider.load(id)).countedResults;
    expect(count).toMatchObject({ ballotCount: 1, totalPoints: 1 });
    expect((await s.provider.load(id)).results).toBeNull();
    await s.provider.manage("count", id);
    expect((await s.provider.load(id)).countedResults).toEqual(count);
    for (const account of [student, null]) {
      s.account(account);
      expect(await s.provider.load(id)).toMatchObject({ results: null, countedResults: null, history: [] });
      await expect(s.provider.manage("count", id)).rejects.toMatchObject({ code: "organiser-required" });
      await expect(s.provider.manage("publish", id)).rejects.toMatchObject({ code: "organiser-required" });
    }
    s.account(owner);
    await s.provider.manage("count", id); await s.provider.manage("publish", id);
    s.account(student);
    expect(await s.provider.load(id)).toMatchObject({ results: { ballotCount: 1 }, history: [{ id, title: "Student results" }] });
    s.account(owner);
    await s.provider.manage("create", undefined, { title: "Next round", method: "ranked" });
    s.account(student);
    expect(await s.provider.load()).toMatchObject({ results: null, history: [{ id, title: "Student results" }] });
    expect((await s.provider.load(id)).results?.ballotCount).toBe(1);
  });
  it.each(["single", "approval", "ranked"] as VotingMethod[])("supports %s and permanently rejects duplicate/concurrent votes", async method => {
    const s = setup();
    const id = await s.provider.manage("create", undefined, { title: "Student funding", method });
    await s.provider.manage("open", id);
    s.account(student);
    const choices = method === "single" ? ["a"] : method === "approval" ? ["a", "c"] : ["b", "c", "a"];
    const raced = await Promise.allSettled([s.provider.cast(id, choices), s.provider.cast(id, choices)]);
    expect(raced.filter(value => value.status === "fulfilled")).toHaveLength(1);
    expect(raced.find(value => value.status === "rejected")).toMatchObject({ reason: { code: "already-voted" } });
    expect((await s.provider.load()).ballot?.choices).toEqual(choices);
    s.account(owner);
    expect((await s.provider.load()).ballot).toBeNull();
    await expect(s.provider.manage("configure", id, { title: "Changed", method: "single" })).rejects.toMatchObject({ code: "method-locked" });
    await expect(s.provider.manage("publish", id)).rejects.toMatchObject({ code: "close-before-publishing" });
    await s.provider.manage("close", id); await s.provider.manage("count", id); await s.provider.manage("publish", id);
    const result = (await s.provider.load()).results!;
    expect(result.ballotCount).toBe(1);
    expect(result.rows.reduce((sum, row) => sum + row.fundingCents, result.unallocatedCents)).toBe(10_000_000);
  });
  it("protects organiser actions, student ballots, eligibility and unpublished results", async () => {
    const s = setup(), id = await s.provider.manage("create", undefined, { title: "University round", method: "single" });
    for (const account of [student, null]) {
      s.account(account); await expect(s.provider.manage("open", id)).rejects.toMatchObject({ code: "organiser-required" });
    }
    s.account(owner); await s.provider.manage("open", id);
    await expect(s.provider.cast(id, ["a"])).rejects.toMatchObject({ code: "student-required" });
    s.account(student);
    await expect(s.provider.cast(id, ["unpublished"])).rejects.toMatchObject({ code: "invalid-ballot" });
    expect((await s.provider.load()).results).toBeNull();
    s.account(owner); await s.provider.manage("close", id); s.account(student);
    await expect(s.provider.cast(id, ["a"])).rejects.toMatchObject({ code: "voting-not-open" });
  });
  it("freezes project snapshots at opening and preserves each round's separate ballot/history", async () => {
    const s = setup(), first = await s.provider.manage("create", undefined, { title: "First round", method: "single" });
    await s.provider.manage("configure", first, { title: "First round", method: "approval" });
    await s.provider.manage("open", first); s.projects[0].title = "Later edit";
    expect((await s.provider.load()).round?.projects[0].title).toBe("a");
    s.account(student); await s.provider.cast(first, ["a"]);
    s.account(owner); await s.provider.manage("close", first); await s.provider.manage("count", first); await s.provider.manage("publish", first);
    const second = await s.provider.manage("create", undefined, { title: "Second round", method: "ranked" });
    await s.provider.manage("open", second); s.account(student); await s.provider.cast(second, ["a", "b", "c"]);
    expect((await s.provider.load(first)).ballot?.choices).toEqual(["a"]);
    expect((await s.provider.load()).ballot?.choices).toEqual(["a", "b", "c"]);
    expect((await s.provider.load()).history).toEqual([{ id: first, title: "First round" }]);
  });
  it("does not stage accounts/rounds or invent a compatible sandbox endpoint", async () => {
    expect((await setup().provider.load()).round).toBeNull();
    await expect(setup().provider.load("missing")).rejects.toMatchObject({ code: "round-not-found" });
    await expect(createApiVotingProvider().load()).rejects.toThrow("student_voting_api_unavailable");
  });
});
