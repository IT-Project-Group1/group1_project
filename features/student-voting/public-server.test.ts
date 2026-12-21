import { describe, expect, it, vi } from "vitest";
import { castPublicVote, loadPublicVoting, publicProjectImage } from "./public-server";
import { VotingServerError, type AdminWrite, type StoredDocument } from "./server-rest";
import { calculateResults } from "./logic";
import { decodeRound } from "./decode";

const browser = "11111111-1111-4111-8111-111111111111", other = "22222222-2222-4222-8222-222222222222";
function setup(method = "single") {
  const docs = new Map<string, StoredDocument>(); let version = 0;
  const put = (path: string, data: Record<string, unknown>) => docs.set(path, { id: path.split("/").at(-1)!, data: structuredClone(data), updateTime: String(++version) });
  const path = "givingVotingRounds/public-round";
  put(path, { audience: "public", proposalSource: "organisers", title: "Community round", status: "open", opensAt: 10, closesAt: 10000, method, budgetCents: 100000,
    projectIds: ["a", "b"], projects: ["a", "b"].map(id => ({ id, title: "Project " + id, description: "A university community project.", requestedCents: 10000 })), internalField: "private-value" });
  const store = {
    get: vi.fn((path: string) => Promise.resolve(structuredClone(docs.get(path) ?? null))),
    commit: vi.fn((writes: AdminWrite[]) => {
      if (writes.some(write => (docs.get(write.path)?.updateTime ?? null) !== write.version)) return Promise.reject(new VotingServerError("round-changed", 409));
      writes.forEach(write => put(write.path, write.data)); return Promise.resolve();
    }),
  };
  return { store, docs, path, put, update: (data: Record<string, unknown>) => put(path, { ...docs.get(path)!.data, ...data }) };
}
describe("public ballots on the local server", () => {
  it.each(["single", "approval", "ranked"])("accepts valid %s choices once per browser and persists across reloads", async method => {
    const s = setup(method), choices = method === "single" ? ["a"] : ["b", "a"];
    expect((await loadPublicVoting(s.store, "public-round", browser)).ballot).toBeNull();
    await castPublicVote(s.store, { roundId: "public-round", choices }, browser, 100);
    expect((await loadPublicVoting(s.store, "public-round", browser)).ballot).toEqual({ choices, castAt: 100 });
    expect((await loadPublicVoting(s.store, "public-round", other)).ballot).toBeNull();
    await expect(castPublicVote(s.store, { roundId: "public-round", choices }, browser, 200)).rejects.toMatchObject({ code: "already-voted" });
  });
  it("atomically rejects simultaneous repeat submissions and accepts a different browser", async () => {
    const s = setup(), input = { roundId: "public-round", choices: ["a"] };
    const attempts = await Promise.allSettled([castPublicVote(s.store, input, browser, 100), castPublicVote(s.store, input, browser, 100), castPublicVote(s.store, input, other, 100)]);
    expect(attempts.filter(result => result.status === "fulfilled")).toHaveLength(2);
    expect(attempts.find(result => result.status === "rejected")).toMatchObject({ reason: { code: "already-voted" } });
    expect([...s.docs.keys()].filter(path => path.includes("/ballots/"))).toHaveLength(2);
  });
  it("rechecks closure when a concurrent round change conflicts with a ballot commit", async () => {
    const s = setup();
    s.store.commit.mockImplementationOnce(() => { s.update({ status: "closed" }); return Promise.reject(new VotingServerError("round-changed", 409)); });
    await expect(castPublicVote(s.store, { roundId: "public-round", choices: ["a"] }, browser, 100)).rejects.toMatchObject({ code: "voting-not-open" });
    expect([...s.docs.keys()].some(path => path.includes("/ballots/"))).toBe(false);
  });
  it("rejects university, deleted, unopened, expired and invalid ballots without storing votes", async () => {
    const cases = [
      { change: { audience: "university" }, code: "public-round-required" },
      { change: { deletionPending: true }, code: "round-not-found" },
      { change: { status: "draft" }, code: "voting-not-open" },
      { change: { status: "closed" }, code: "voting-not-open" },
      { change: { closesAt: 50 }, code: "voting-not-open" },
    ];
    for (const { change, code } of cases) {
      const s = setup(); s.update(change);
      await expect(castPublicVote(s.store, { roundId: "public-round", choices: ["a"] }, browser, 100)).rejects.toMatchObject({ code });
      expect(s.store.commit).not.toHaveBeenCalled();
    }
    const s = setup();
    for (const choices of [[], ["unknown"], ["a", "a"], ["a", "b"], "a"]) await expect(castPublicVote(s.store, { roundId: "public-round", choices }, browser, 100)).rejects.toMatchObject({ code: "invalid-ballot" });
    await expect(castPublicVote(s.store, { roundId: "public-round", choices: ["a"] }, null, 100)).rejects.toMatchObject({ code: "browser-session-required" });
    await expect(loadPublicVoting(s.store, "../bad", browser)).rejects.toMatchObject({ code: "invalid-id" });
    expect(s.store.commit).not.toHaveBeenCalled();
  });
  it("exposes results only after publication and strips non-public round fields", async () => {
    const s = setup(); s.update({ status: "closed" });
    const results = calculateResults(decodeRound("public-round", s.docs.get(s.path)!.data), []);
    s.put(s.path + "/results/counted", { ...results });
    const privateOverview = await loadPublicVoting(s.store, "public-round", browser);
    expect(privateOverview.results).toBeNull(); expect(privateOverview.round).not.toHaveProperty("internalField");
    expect(s.store.get).not.toHaveBeenCalledWith(s.path + "/results/counted");
    s.put(s.path + "/results/published", { ...results }); s.update({ status: "published" });
    expect((await loadPublicVoting(s.store, "public-round", browser)).results).toEqual(results);
  });
  it("serves only frozen public project pictures, never evidence or arbitrary paths", async () => {
    const s = setup(), projects = structuredClone(s.docs.get(s.path)!.data.projects) as Record<string, unknown>[];
    projects[0].image = { path: "proposal-images/a/image.webp", width: 600, height: 400 }; s.update({ projects });
    expect(await publicProjectImage(s.store, "public-round", "a")).toBe("proposal-images/a/image.webp");
    await expect(publicProjectImage(s.store, "public-round", "missing")).rejects.toMatchObject({ code: "image-not-found" });
    projects[0].image = { path: "proposal-evidence/a/attachment.pdf", width: 600, height: 400 }; s.update({ projects });
    await expect(publicProjectImage(s.store, "public-round", "a")).rejects.toMatchObject({ code: "image-not-found" });
  });
});
