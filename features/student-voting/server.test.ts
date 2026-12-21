import { describe, expect, it, vi } from "vitest";
import { createVotingAdminStore, decodeValue, encodeValue, VotingServerError, type StoredDocument } from "./server-rest";
import { manageVotingRound } from "./server";

function store() {
  const docs = new Map<string, StoredDocument>(); let version = 0;
  const put = (path: string, data: Record<string, unknown>) => docs.set(path, { id: path.split("/").at(-1)!, data: structuredClone(data), updateTime: String(++version) });
  put("givingRounds/university", { budgetCents: 100 });
  put("givingRoundSchedules/university", { proposalOpensAt: 100, proposalClosesAt: 1000, votingOpensAt: 1000, votingClosesAt: 3000, submissionsEnabled: false });
  const api: ReturnType<typeof createVotingAdminStore> = {
    async transaction(work) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const snapshot = structuredClone(docs), deletes: string[] = [];
        const result = await work({
          get: path => Promise.resolve(structuredClone(snapshot.get(path) ?? null)),
          list: collection => Promise.resolve([...snapshot.entries()].filter(([path]) => path.startsWith(collection + "/") && path.split("/").length === collection.split("/").length + 1).map(([, row]) => structuredClone(row))),
          erase: paths => { deletes.push(...paths); },
        });
        if (JSON.stringify([...snapshot]) !== JSON.stringify([...docs])) {
          if (attempt < 2) continue;
          throw new VotingServerError("round-changed", 409);
        }
        deletes.forEach(path => docs.delete(path));
        return result;
      }
      throw new VotingServerError("round-changed", 409);
    },
    get: path => Promise.resolve(structuredClone(docs.get(path) ?? null)),
    list: collection => Promise.resolve(structuredClone([...docs.entries()].filter(([path]) => path.startsWith(collection + "/") && path.split("/").length === collection.split("/").length + 1).map(([, doc]) => doc))),
    commit(writes) {
      if (writes.some(write => (docs.get(write.path)?.updateTime ?? null) !== write.version)) return Promise.reject(new VotingServerError("round-changed", 409));
      writes.forEach(write => put(write.path, write.data)); return Promise.resolve();
    },
    organiser: () => Promise.resolve("organiser"),
    erase: (paths, versions = {}) => {
      if (Object.entries(versions).some(([path, version]) => docs.get(path)?.updateTime !== version)) return Promise.reject(new VotingServerError("round-delete-incomplete", 503));
      paths.forEach(path => docs.delete(path)); return Promise.resolve();
    },
    deleteImage: () => Promise.resolve(),
  };
  return { api, put, docs };
}
function deletionStore() {
  const s = store();
  const project = (id: string) => ({ id, title: id, description: "University project description", requestedCents: 100, image: { path: `proposal-images/${id}/image.webp`, width: 600, height: 400 } });
  const round = { title: "Summer round", method: "single", status: "published", opensAt: 1000, closesAt: 3000, budgetCents: 100 };
  s.put("givingVotingRounds/old", { ...round, projectIds: ["owned", "shared"], projects: [project("owned"), project("shared")] });
  s.put("givingVotingRounds/other", { ...round, projectIds: ["shared"], projects: [project("shared")] });
  s.put("givingVotingRounds/current", { ...round, title: "Current round", status: "draft", includeLegacyProposals: false, projectIds: [], projects: [] });
  s.put("givingVotingSettings/university", { roundId: "current" });
  for (const id of ["owned", "shared", "pending"]) {
    s.put(`givingProposals/${id}`, { ...project(id), roundId: "university", votingRoundId: "old", status: id === "pending" ? "submitted" : "published" });
    s.put(`givingProposalImages/${id}`, { ownerUid: "student", status: "attached" });
    s.put(`givingProposalEvidence/${id}`, { creatorUid: "student", file: { path: `proposal-evidence/${id}/attachment.pdf`, name: "costs.pdf", contentType: "application/pdf", size: 100 } });
    s.put(`givingEvidenceUploads/${id}`, { ownerUid: "student", status: "attached" });
  }
  s.put("givingProposals/untouched", { roundId: "university", votingRoundId: "current", status: "submitted" });
  s.put("givingVotingRounds/old/ballots/student", { choices: ["owned"], castAt: 1500 });
  s.put("givingVotingRounds/old/results/published", { roundId: "old" });
  s.put("givingAccounts/student", { role: "participant" });
  return s;
}
describe("trusted voting round management", () => {
  it("creates public rounds with organiser-only proposals and locks audience changes", async () => {
    const s = store();
    const configuration = { title: "Community round", audience: "public", method: "approval" };
    const id = await manageVotingRound(s.api, { action: "create", configuration });
    expect(s.docs.get(`givingVotingRounds/${id}`)?.data).toMatchObject({ audience: "public", proposalSource: "organisers", includeLegacyProposals: false });
    expect(s.docs.get("givingRoundSchedules/university")?.data).toMatchObject({ proposalSource: "organisers", submissionsEnabled: true });
    await expect(manageVotingRound(s.api, { action: "configure", roundId: id, configuration: { ...configuration, audience: "university" } })).rejects.toMatchObject({ code: "audience-locked" });
    await expect(manageVotingRound(s.api, { action: "configure", roundId: id, configuration: { ...configuration, proposalSource: "students" } })).rejects.toMatchObject({ code: "invalid-configuration" });
    await manageVotingRound(s.api, { action: "configure", roundId: id, configuration: { title: "Updated community round", method: "ranked" } });
    expect(s.docs.get(`givingVotingRounds/${id}`)?.data).toMatchObject({ audience: "public", proposalSource: "organisers", method: "ranked" });
  });
  it("rejects unknown audiences and public student submissions without writing", async () => {
    const s = store(), before = structuredClone([...s.docs]);
    for (const configuration of [{ title: "Invalid public round", method: "single", audience: "public", proposalSource: "students" }, { title: "Invalid access", method: "single", audience: "anyone" }]) {
      await expect(manageVotingRound(s.api, { action: "create", configuration })).rejects.toMatchObject({ code: "invalid-configuration" });
    }
    expect([...s.docs]).toEqual(before);
  });
  it.each(["students", "organisers"] as const)("persists the %s project source and locks it after creation", async proposalSource => {
    const s = store();
    const configuration = { title: "Interview round", method: "single" as const, proposalSource };
    const id = await manageVotingRound(s.api, { action: "create", configuration });
    expect(s.docs.get(`givingVotingRounds/${id}`)?.data).toMatchObject({ proposalSource, includeLegacyProposals: proposalSource === "students" });
    expect(s.docs.get("givingRoundSchedules/university")?.data).toMatchObject({ proposalSource, submissionsEnabled: proposalSource === "organisers" });
    const before = structuredClone([...s.docs]);
    await expect(manageVotingRound(s.api, { action: "configure", roundId: id, configuration: { ...configuration, proposalSource: proposalSource === "students" ? "organisers" : "students" } })).rejects.toMatchObject({ code: "proposal-source-locked" });
    expect([...s.docs]).toEqual(before);
    await manageVotingRound(s.api, { action: "configure", roundId: id, configuration: { title: "Updated description", method: "ranked" } });
    expect(s.docs.get("givingRoundSchedules/university")?.data).toMatchObject({ proposalSource, submissionsEnabled: proposalSource === "organisers" });
  });
  it("defaults old clients to student proposals and rejects unknown sources", async () => {
    const s = store();
    await expect(manageVotingRound(s.api, { action: "create", configuration: { title: "Invalid source", method: "single", proposalSource: "everyone" } })).rejects.toMatchObject({ code: "invalid-configuration" });
    const id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Old client", method: "single" } });
    expect(s.docs.get(`givingVotingRounds/${id}`)?.data.proposalSource).toBe("students");
  });
  it("freezes only scoped projects after organiser preparation finishes", async () => {
    const s = store();
    const id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Organiser projects", method: "ranked", proposalSource: "organisers" } });
    const project = { roundId: "university", status: "published", title: "Campus garden", description: "A shared garden on the university campus.", requestedCents: 100 };
    s.put("givingProposals/legacy", project);
    s.put("givingProposals/current", { ...project, votingRoundId: id });
    await expect(manageVotingRound(s.api, { action: "open", roundId: id })).rejects.toMatchObject({ code: "proposals-still-open" });
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, submissionsEnabled: false });
    await manageVotingRound(s.api, { action: "open", roundId: id });
    expect(s.docs.get(`givingVotingRounds/${id}`)?.data.projectIds).toEqual(["current"]);
  });
  it.each([false, true])("deletes an empty current draft with submissions enabled=%s and preserves accounts", async submissionsEnabled => {
    const s = store();
    s.put("givingAccounts/student", { role: "participant" });
    s.put("givingAccountQuotas/participant", { count: 1 });
    const id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Empty round", method: "single" } }, 1500);
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, submissionsEnabled });
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600)).rejects.toMatchObject({ code: "organiser-required" });
    await manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser");
    for (const path of [`givingVotingRounds/${id}`, "givingVotingSettings/university", "givingRoundSchedules/university"]) expect(s.docs.has(path)).toBe(false);
    for (const path of ["givingAccounts/student", "givingAccountQuotas/participant", "givingRounds/university"]) expect(s.docs.has(path)).toBe(true);
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1700, "organiser")).resolves.toBe(id);
    await expect(manageVotingRound(s.api, { action: "create", configuration: { title: "New round", method: "approval" } }, 1800)).resolves.not.toBe(id);
  });
  it.each(["submitted", "shortlisted", "rejected", "published"])("refuses empty-round deletion with a %s proposal without changing data", async status => {
    const s = store(), id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Not empty", method: "single" } });
    s.put("givingProposals/project", { votingRoundId: id, status });
    const before = structuredClone([...s.docs]);
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser")).rejects.toMatchObject({ code: "round-not-empty" });
    expect([...s.docs]).toEqual(before);
  });
  it.each(["open", "closed", "published"])("does not cancel a %s round even without ballots", async status => {
    const s = store(), id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Voting phase", method: "single" } });
    s.put(`givingVotingRounds/${id}`, { ...s.docs.get(`givingVotingRounds/${id}`)!.data, status });
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser")).rejects.toMatchObject({ code: "empty-draft-only" });
    expect(s.docs.has(`givingVotingRounds/${id}`)).toBe(true);
  });
  it.each(["ballots/student", "results/published"])("protects an inconsistent draft with existing %s", async suffix => {
    const s = store(), id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Existing records", method: "single" } });
    s.put(`givingVotingRounds/${id}/${suffix}`, { choices: [] });
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser")).rejects.toMatchObject({ code: "round-not-empty" });
    expect(s.docs.has(`givingVotingRounds/${id}/${suffix}`)).toBe(true);
  });
  it("protects legacy proposals but ignores proposals explicitly belonging to another round", async () => {
    const s = store(), id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Legacy scope", method: "single" } });
    s.put("givingProposals/legacy", { status: "submitted" });
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser")).rejects.toMatchObject({ code: "round-not-empty" });
    s.put(`givingVotingRounds/${id}`, { ...s.docs.get(`givingVotingRounds/${id}`)!.data, includeLegacyProposals: false });
    s.put("givingProposals/other", { votingRoundId: "another-round", status: "submitted" });
    await manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser");
    expect(s.docs.has("givingProposals/legacy")).toBe(true);
    expect(s.docs.has("givingProposals/other")).toBe(true);
  });
  it("never clears another current round or mismatched submission settings", async () => {
    const s = store(), id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Changed round", method: "single" } });
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, activeRoundId: "different" });
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser")).rejects.toMatchObject({ code: "round-changed" });
    s.put("givingVotingSettings/university", { roundId: "different" });
    await expect(manageVotingRound(s.api, { action: "delete-empty", roundId: id }, 1600, "organiser")).rejects.toMatchObject({ code: "empty-draft-only" });
    expect(s.docs.get("givingVotingSettings/university")?.data.roundId).toBe("different");
  });
  it("deletes previous round data while preserving accounts, current data and shared pictures", async () => {
    const s = deletionStore(), images = vi.spyOn(s.api, "deleteImage");
    const current = structuredClone(s.docs.get("givingVotingRounds/current")!.data);
    await manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser");
    for (const path of ["givingVotingRounds/old", "givingVotingRounds/old/ballots/student", "givingVotingRounds/old/results/published", "givingProposals/owned", "givingProposals/pending", "givingProposalImages/owned", "givingProposalEvidence/owned", "givingProposalEvidence/pending", "givingEvidenceUploads/owned", "givingEvidenceUploads/pending", "givingRoundDeletions/old"]) expect(s.docs.has(path)).toBe(false);
    expect(s.docs.get("givingVotingRounds/current")!.data).toEqual(current);
    for (const path of ["givingAccounts/student", "givingProposals/untouched", "givingProposals/shared", "givingProposalImages/shared", "givingProposalEvidence/shared", "givingEvidenceUploads/shared", "givingVotingRounds/other"]) expect(s.docs.has(path)).toBe(true);
    expect(images.mock.calls.map(call => call[0]).sort()).toEqual(["proposal-evidence/owned/attachment.pdf", "proposal-evidence/pending/attachment.pdf", "proposal-images/owned/image.webp", "proposal-images/pending/image.webp"]);
    await expect(manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser")).resolves.toBe("old");
  });
  it.each(["draft", "open", "closed"])("rejects deleting a %s current round or unauthenticated deletion without changing data", async status => {
    const s = deletionStore();
    s.put("givingVotingRounds/current", { ...s.docs.get("givingVotingRounds/current")!.data, status });
    const before = structuredClone([...s.docs]);
    await expect(manageVotingRound(s.api, { action: "delete", roundId: "current" }, 5000, "organiser")).rejects.toMatchObject({ code: "cannot-delete-current-round" });
    await expect(manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000)).rejects.toMatchObject({ code: "organiser-required" });
    expect([...s.docs]).toEqual(before);
  });
  it("deletes a published current round and clears its pointer and schedule without deleting accounts", async () => {
    const s = deletionStore();
    s.put("givingVotingSettings/university", { roundId: "old" });
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, activeRoundId: "old" });
    await manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser");
    expect(s.docs.has("givingVotingSettings/university")).toBe(false);
    expect(s.docs.has("givingRoundSchedules/university")).toBe(false);
    expect(s.docs.has("givingAccounts/student")).toBe(true);
    const next = await manageVotingRound(s.api, { action: "create", configuration: { title: "Fresh round", method: "single" } }, 6000);
    expect(s.docs.get("givingVotingSettings/university")?.data.roundId).toBe(next);
  });
  it("blocks starting another round during current-round cleanup and supports retry", async () => {
    const s = deletionStore();
    s.put("givingVotingSettings/university", { roundId: "old" });
    vi.spyOn(s.api, "deleteImage").mockRejectedValueOnce(new Error("Storage offline"));
    await expect(manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser")).rejects.toMatchObject({ code: "round-delete-incomplete" });
    await expect(manageVotingRound(s.api, { action: "create", configuration: { title: "Too early", method: "single" } }, 5000)).rejects.toMatchObject({ code: "round-delete-incomplete" });
    await manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser");
    expect(s.docs.has("givingRoundDeletions/old")).toBe(false);
  });
  it("does not let a stale concurrent deletion erase a newly created round", async () => {
    const s = deletionStore();
    s.put("givingVotingSettings/university", { roundId: "old" });
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, activeRoundId: "old" });
    const erase = s.api.erase.bind(s.api);
    let fresh: string | undefined;
    vi.spyOn(s.api, "erase").mockImplementation(async (paths, versions) => {
      if (paths.includes("givingRoundDeletions/old") && !fresh) {
        await erase(paths, versions);
        fresh = await manageVotingRound(s.api, { action: "create", configuration: { title: "New round", method: "single" } }, 6000);
      }
      return erase(paths, versions);
    });
    await manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser");
    expect(s.docs.get("givingVotingSettings/university")?.data.roundId).toBe(fresh);
    expect(s.docs.get("givingRoundSchedules/university")?.data.activeRoundId).toBe(fresh);
  });
  it("retains a retry plan when image cleanup fails and finishes on retry", async () => {
    const s = deletionStore(), images = vi.spyOn(s.api, "deleteImage").mockRejectedValueOnce(new Error("Storage offline"));
    await expect(manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser")).rejects.toMatchObject({ code: "round-delete-incomplete" });
    expect(s.docs.get("givingVotingRounds/old")?.data.deletionPending).toBe(true);
    expect(s.docs.has("givingRoundDeletions/old")).toBe(true);
    await manageVotingRound(s.api, { action: "delete", roundId: "old" }, 5000, "organiser");
    expect(s.docs.has("givingVotingRounds/old")).toBe(false);
    expect(s.docs.has("givingRoundDeletions/old")).toBe(false);
    expect(images).toHaveBeenCalledTimes(5);
  });
  it("adds exactly four published demo proposals once, only to the current open draft", async () => {
    const s = store();
    const id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Demo round", method: "single" } }, 1500);
    const action = { action: "demo-proposals", roundId: id };
    await expect(manageVotingRound(s.api, action, 1500)).rejects.toMatchObject({ code: "organiser-required" });
    await expect(manageVotingRound(s.api, action, 1500, "organiser")).rejects.toMatchObject({ code: "demo-submissions-closed" });
    const schedule = s.docs.get("givingRoundSchedules/university")!.data;
    s.put("givingRoundSchedules/university", { ...schedule, submissionsEnabled: true });
    await manageVotingRound(s.api, action, 1500, "organiser");
    await manageVotingRound(s.api, action, 1500, "organiser");
    const proposals = await s.api.list("givingProposals");
    expect(proposals).toHaveLength(4);
    for (const proposal of proposals) expect(proposal.data).toMatchObject({ status: "published", creatorUid: "organiser", votingRoundId: id, title: expect.stringMatching(/^Demo:/) });
    s.put("givingRoundSchedules/university", { ...schedule, submissionsEnabled: false });
    await manageVotingRound(s.api, { action: "open", roundId: id }, 1600);
    expect(s.docs.get(`givingVotingRounds/${id}`)?.data.projectIds).toHaveLength(4);
    await expect(manageVotingRound(s.api, action, 1600, "organiser")).rejects.toMatchObject({ code: "method-locked" });
  });
  it("sets up the complete round before submissions and keeps later ballots separate", async () => {
    const s = store();
    s.docs.delete("givingRoundSchedules/university");
    const first = await manageVotingRound(s.api, { action: "create", configuration: { title: "Summer 2026", method: "approval", proposalBrief: "Campus sustainability projects" } }, 1500);
    const schedulePath = "givingRoundSchedules/university";
    expect(s.docs.get(schedulePath)?.data).toMatchObject({ activeRoundId: first, submissionsEnabled: false, roundTitle: "Summer 2026", votingOpensAt: null });
    expect(s.docs.get(`givingVotingRounds/${first}`)?.data).toMatchObject({ status: "draft", manualVoting: true, proposalBrief: "Campus sustainability projects" });
    s.put(schedulePath, { ...s.docs.get(schedulePath)!.data, submissionsEnabled: true });
    await expect(manageVotingRound(s.api, { action: "open", roundId: first }, 1600)).rejects.toMatchObject({ code: "proposals-still-open" });
    s.put("givingProposals/first", { roundId: "university", votingRoundId: first, status: "published", title: "First project", description: "First project description", requestedCents: 100 });
    s.put(schedulePath, { ...s.docs.get(schedulePath)!.data, submissionsEnabled: false });
    await manageVotingRound(s.api, { action: "open", roundId: first }, 1700);
    expect(s.docs.get(`givingVotingRounds/${first}`)?.data.opensAt).toBe(1700);
    await manageVotingRound(s.api, { action: "close", roundId: first }, 1800);
    expect(s.docs.has(`givingVotingRounds/${first}/results/published`)).toBe(false);
    await manageVotingRound(s.api, { action: "count", roundId: first }, 1900);
    await manageVotingRound(s.api, { action: "publish", roundId: first }, 1900);
    const second = await manageVotingRound(s.api, { action: "create", configuration: { title: "Winter 2026", method: "ranked" } }, 2000);
    await expect(manageVotingRound(s.api, { action: "open", roundId: second }, 2100)).rejects.toMatchObject({ code: "no-published-projects" });
    s.put("givingProposals/second", { roundId: "university", votingRoundId: second, status: "published", title: "Second project", description: "Second project description", requestedCents: 100 });
    s.put("givingProposals/old", { roundId: "university", status: "published", title: "Legacy project", description: "Legacy project description", requestedCents: 100 });
    await manageVotingRound(s.api, { action: "open", roundId: second }, 2200);
    expect(s.docs.get(`givingVotingRounds/${second}`)?.data.projectIds).toEqual(["second"]);
    expect(s.docs.get(`givingVotingRounds/${first}`)?.data.projectIds).toEqual(["first"]);
  });
  it("upgrades a legacy draft on save without deleting its proposals or requiring old dates", async () => {
    const s = store();
    s.put("givingVotingSettings/university", { roundId: "legacy" });
    s.put("givingVotingRounds/legacy", { title: "Legacy round", method: "single", status: "draft", opensAt: 1000, closesAt: 3000,
      budgetCents: 100, projectIds: [], projects: [] });
    await manageVotingRound(s.api, { action: "configure", roundId: "legacy", configuration: { title: "Updated round", method: "ranked", proposalBrief: "A new brief" } }, 5000);
    expect(s.docs.get("givingRoundSchedules/university")?.data).toMatchObject({ activeRoundId: "legacy", roundTitle: "Updated round", proposalBrief: "A new brief", includeLegacyProposals: true });
    s.put("givingProposals/old", { roundId: "university", status: "published", title: "Old proposal", description: "Existing proposal", requestedCents: 100 });
    await manageVotingRound(s.api, { action: "open", roundId: "legacy" }, 5000);
    expect(s.docs.get("givingVotingRounds/legacy")?.data.projectIds).toEqual(["old"]);
  });
  it("requires manual submissions to be closed before starting voting without proposal deadlines", async () => {
    const s = store();
    const schedule = { proposalMode: "manual", proposalOpensAt: 1, proposalClosesAt: 253402300799999,
      votingOpensAt: 1000, votingClosesAt: 3000, submissionsEnabled: true };
    s.put("givingRoundSchedules/university", schedule);
    s.put("givingProposals/a", { roundId: "university", status: "published", title: "Project", description: "Description", requestedCents: 100 });
    const id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Manual round", method: "single" } }, 1500);
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, submissionsEnabled: true });
    await expect(manageVotingRound(s.api, { action: "open", roundId: id }, 1500)).rejects.toMatchObject({ code: "proposals-still-open" });
    s.put("givingRoundSchedules/university", { ...schedule, submissionsEnabled: false });
    await manageVotingRound(s.api, { action: "open", roundId: id }, 1500);
    expect(s.docs.get(`givingVotingRounds/${id}`)?.data.status).toBe("open");
  });
  it("requires dates, completed proposal collection and published eligible projects", async () => {
    const s = store();
    const id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Test round", method: "ranked" } }, 500);
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, submissionsEnabled: true });
    await expect(manageVotingRound(s.api, { action: "open", roundId: id }, 500)).rejects.toMatchObject({ code: "proposals-still-open" });
    s.put("givingRoundSchedules/university", { ...s.docs.get("givingRoundSchedules/university")!.data, submissionsEnabled: false });
    await expect(manageVotingRound(s.api, { action: "open", roundId: id }, 1500)).rejects.toMatchObject({ code: "no-published-projects" });
    s.docs.delete("givingRoundSchedules/university");
    await expect(manageVotingRound(s.api, { action: "create", configuration: { title: "Another", method: "single" } }, 1500)).rejects.toMatchObject({ code: "finish-current-round" });
  });
  it("freezes only published projects, closes permanently and publishes only aggregate values", async () => {
    const s = store();
    s.put("givingProposals/a", { roundId: "university", status: "published", title: "Project", description: "Description", requestedCents: 100, creatorUid: "private-owner", image: { path: "proposal-images/a/image.webp", width: 600, height: 400 } });
    s.put("givingProposals/b", { roundId: "university", status: "rejected", title: "Private proposal" });
    const id = await manageVotingRound(s.api, { action: "create", configuration: { title: "Test round", method: "single" } }, 1500);
    await manageVotingRound(s.api, { action: "open", roundId: id }, 1500);
    const path = `givingVotingRounds/${id}`;
    expect(s.docs.get(path)?.data.projectIds).toEqual(["a"]);
    expect((s.docs.get(path)?.data.projects as { image: unknown }[])[0].image).toEqual({ path: "proposal-images/a/image.webp", width: 600, height: 400 });
    expect(JSON.stringify(s.docs.get(path)?.data)).not.toContain("private-owner");
    await expect(manageVotingRound(s.api, { action: "configure", roundId: id, configuration: { title: "New title", method: "approval" } }, 1500)).rejects.toMatchObject({ code: "method-locked" });
    s.put(`${path}/ballots/student-uid`, { choices: ["a"], castAt: 1500 });
    await expect(manageVotingRound(s.api, { action: "count", roundId: id }, 1600)).rejects.toMatchObject({ code: "close-before-counting" });
    await expect(manageVotingRound(s.api, { action: "publish", roundId: id }, 1600)).rejects.toMatchObject({ code: "close-before-publishing" });
    await manageVotingRound(s.api, { action: "close", roundId: id }, 1600);
    await expect(manageVotingRound(s.api, { action: "open", roundId: id }, 1600)).rejects.toMatchObject({ code: "method-locked" });
    await expect(manageVotingRound(s.api, { action: "publish", roundId: id }, 1600)).rejects.toMatchObject({ code: "count-before-publishing" });
    expect(s.docs.has(`${path}/results/published`)).toBe(false);
    await manageVotingRound(s.api, { action: "count", roundId: id }, 1600);
    const counted = structuredClone(s.docs.get(`${path}/results/counted`));
    expect(s.docs.get(path)?.data.status).toBe("closed");
    expect(s.docs.has(`${path}/results/published`)).toBe(false);
    await manageVotingRound(s.api, { action: "count", roundId: id }, 1600);
    expect(s.docs.get(`${path}/results/counted`)).toEqual(counted);
    const readBallots = vi.spyOn(s.api, "list");
    await manageVotingRound(s.api, { action: "publish", roundId: id }, 1600);
    expect(readBallots).not.toHaveBeenCalled();
    expect(s.docs.get(`${path}/results/published`)?.data).toEqual(counted?.data);
    const result = s.docs.get(`${path}/results/published`)!.data;
    expect(result.ballotCount).toBe(1); expect(result.totalPoints).toBe(1);
    expect(JSON.stringify(result)).not.toContain("student-uid");
    expect(JSON.stringify(result)).not.toContain("choices");
    await manageVotingRound(s.api, { action: "publish", roundId: id }, 1600);
  });
  it("round-trips nested Firestore fields without credentials or loss of cents", () => {
    const value = { budget: 10000000, optional: null, enabled: true, projects: [{ title: "Campus", ranks: [3, 2, 1] }] };
    expect(decodeValue(encodeValue(value))).toEqual(value);
    expect(decodeValue({ timestampValue: "2026-11-22T12:00:00Z" })).toBe(Date.parse("2026-11-22T12:00:00Z"));
    expect(() => encodeValue(undefined)).toThrow();
  });
  it("verifies authentication and private organiser membership before server administration", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const admin = createVotingAdminStore(fetcher);
    await expect(admin.organiser(null)).rejects.toMatchObject({ status: 401 });
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValueOnce(new Response(JSON.stringify({ users: [{ localId: "student", email: "student@student.uibk.ac.at" }] })));
    await expect(admin.organiser("local-token")).rejects.toMatchObject({ status: 403 });
    fetcher.mockResolvedValueOnce(new Response(JSON.stringify({ users: [{ localId: "organiser", email: "organiser@organisors.uibk.ac.at" }] })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ name: "accounts/organiser", updateTime: "version", fields: { role: { stringValue: "organiser" } } })));
    await expect(admin.organiser("local-token")).rejects.toMatchObject({ status: 403 });
  });
});
