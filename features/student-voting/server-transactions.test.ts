import { describe, expect, it, vi } from "vitest";
import { createVotingAdminStore, VotingServerError } from "./server-rest";

const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
const urlText = (input: RequestInfo | URL) => typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
const bodyText = (init: RequestInit | undefined) => typeof init?.body === "string" ? init.body : "";

describe("transactional empty-round administration", () => {
  it("uses a single transaction for reads, collection queries and atomic deletes", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(response({ transaction: "local-transaction" }))
      .mockResolvedValueOnce(response([{ found: { name: "documents/givingVotingRounds/empty", fields: { title: { stringValue: "Empty" } }, updateTime: "version" } }]))
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response({}));
    const store = createVotingAdminStore(fetcher);
    await expect(store.transaction(async transaction => {
      expect((await transaction.get("givingVotingRounds/empty"))?.data.title).toBe("Empty");
      expect(await transaction.list("givingProposals")).toEqual([]);
      transaction.erase(["givingVotingRounds/empty", "givingVotingSettings/university"]);
      return "empty";
    })).resolves.toBe("empty");
    expect(JSON.parse(bodyText(fetcher.mock.calls[1][1]))).toMatchObject({ transaction: "local-transaction", documents: [expect.stringContaining("givingVotingRounds/empty")] });
    expect(JSON.parse(bodyText(fetcher.mock.calls[2][1]))).toMatchObject({ transaction: "local-transaction" });
    expect(JSON.parse(bodyText(fetcher.mock.calls[3][1]))).toMatchObject({ transaction: "local-transaction", writes: [
      { delete: expect.stringContaining("givingVotingRounds/empty") }, { delete: expect.stringContaining("givingVotingSettings/university") },
    ] });
  });
  it("rechecks after a concurrent change and refuses deletion if a proposal has arrived", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(response({ transaction: "first" }))
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response({ error: { status: "ABORTED" } }, 409))
      .mockResolvedValueOnce(response({}))
      .mockResolvedValueOnce(response({ transaction: "second" }))
      .mockResolvedValueOnce(response([{ document: { name: "documents/givingProposals/new", fields: {}, updateTime: "new-version" } }]))
      .mockResolvedValueOnce(response({}));
    const store = createVotingAdminStore(fetcher);
    await expect(store.transaction(async transaction => {
      if ((await transaction.list("givingProposals")).length) throw new VotingServerError("round-not-empty", 409);
      transaction.erase(["givingVotingRounds/empty"]);
    })).rejects.toMatchObject({ code: "round-not-empty" });
    expect(fetcher.mock.calls.filter(([url]) => urlText(url).endsWith(":commit"))).toHaveLength(1);
    expect(fetcher.mock.calls.filter(([url]) => urlText(url).endsWith(":rollback"))).toHaveLength(2);
  });
  it("rolls back on validation failure without issuing a deletion commit", async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(response({ transaction: "cancelled" }))
      .mockResolvedValueOnce(response({}));
    await expect(createVotingAdminStore(fetcher).transaction(() => Promise.reject(new VotingServerError("empty-draft-only", 409)))).rejects.toMatchObject({ code: "empty-draft-only" });
    expect(fetcher.mock.calls.some(([url]) => urlText(url).endsWith(":commit"))).toBe(false);
    expect(urlText(fetcher.mock.calls[1][0])).toContain(":rollback");
  });
});
