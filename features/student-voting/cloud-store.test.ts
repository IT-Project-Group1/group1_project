import { beforeEach, describe, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ set: vi.fn(), create: vi.fn(), update: vi.fn(), commit: vi.fn(), organiser: vi.fn() }));
vi.mock("@/lib/backend/admin", async original => ({ ...await original<object>(), getAdminServices: () => ({ db: { doc: (path: string) => ({ path }), batch: () => ({ set: fake.set, create: fake.create, update: fake.update, commit: fake.commit }) } }), trustedAccount: fake.organiser }));
import { createCloudVotingAdminStore } from "./cloud-store";
beforeEach(() => { vi.clearAllMocks(); fake.commit.mockResolvedValue(undefined); });
describe("cloud voting storage boundary", () => {
  it("publishes a sanitised round mirror atomically without private administration fields", async () => {
    const data = { id: "round", title: "Test round", method: "single", status: "open", opensAt: 1, closesAt: 100, budgetCents: 10000, projects: [], projectIds: [], creatorUid: "private-owner", countedResults: { private: true } };
    await createCloudVotingAdminStore().commit([{ path: "givingVotingRounds/round", data, version: null }]);
    expect(fake.create).toHaveBeenCalledWith({ path: "givingVotingRounds/round" }, data);
    expect(fake.set).toHaveBeenCalledOnce(); const [ref, mirror] = fake.set.mock.calls[0] as [{ path: string }, Record<string, unknown>];
    expect(ref.path).toBe("givingPublicRounds/round"); expect(mirror.creatorUid).toBeUndefined(); expect(mirror.countedResults).toBeUndefined(); expect(mirror.title).toBe("Test round"); expect(fake.commit).toHaveBeenCalledOnce();
  });
  it("retains Firestore version preconditions for concurrent close/cast safety", async () => { await createCloudVotingAdminStore().commit([{ path: "givingVotingRounds/round", data: { id: "round" }, version: "[1,2]" }]); expect(fake.update).toHaveBeenCalledWith({ path: "givingVotingRounds/round" }, { id: "round" }, { lastUpdateTime: expect.objectContaining({ seconds: 1, nanoseconds: 2 }) }); });
  it("converts conflicting batch writes to a retryable round error", async () => { fake.commit.mockRejectedValue(new Error("conflict")); await expect(createCloudVotingAdminStore().commit([{ path: "givingVotingRounds/round", data: {}, version: null }])).rejects.toThrow("round-changed"); });
  it("rejects unsafe document paths before writing", async () => { await expect(createCloudVotingAdminStore().commit([{ path: "givingVotingRounds/../private", data: {}, version: null }])).rejects.toThrow("invalid-id"); expect(fake.commit).not.toHaveBeenCalled(); });
});
