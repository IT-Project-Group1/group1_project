import { describe, expect, it } from "vitest";
import { createOcApiClient, OcApiError } from "@/lib/oc-api";
import { createApiGivingRoundProvider } from "./api-provider";
import { createFixtureGivingRoundProvider, getGivingDemoSeed } from "./fixture-provider";

describe("giving round foundation", () => {
  it("stages the required budget, unique voters and five eligible proposals", () => {
    const seed = getGivingDemoSeed();
    expect(seed.round.budgetEur).toBe(100000);
    expect(new Set(seed.voters.map(v => v.id)).size).toBe(20);
    expect(seed.voters[0].id).toBe("VOTER-001");
    expect(seed.proposals).toHaveLength(5);
    for (const proposal of seed.proposals) {
      expect(seed.round.shortlist).toContain(proposal.ngoId);
      expect(seed.voters.some(v => v.id === proposal.proposerId)).toBe(true);
    }
  });

  it("filters unknown companies and statuses and keeps fixture reads isolated", async () => {
    const provider = createFixtureGivingRoundProvider();
    expect((await provider.list({ companyId: "missing" })).items).toEqual([]);
    expect((await provider.list({ status: "closed" })).items).toEqual([]);
    expect((await provider.list({ cursor: "1" })).items).toEqual([]);
    const first = await provider.list();
    first.items[0].shortlist.length = 0;
    expect((await provider.list()).items[0].shortlist).toHaveLength(5);
    expect((await provider.list()).nextCursor).toBeNull();
  });

  it("forwards API filters and preserves the pagination cursor", async () => {
    let requested = "";
    const seed = getGivingDemoSeed();
    const fakeFetch: typeof fetch = input => {
      requested = input instanceof Request ? input.url : input.toString();
      return Promise.resolve(new Response(JSON.stringify({ data: [seed.round], meta: { nextCursor: "page-two", requestId: "test", simulated: false } })));
    };
    const provider = createApiGivingRoundProvider(createOcApiClient({ baseUrl: "https://example.test", groupKey: "test", fetch: fakeFetch }));
    expect(await provider.list({ companyId: "DEMO-UNIVERSITY", limit: 1 })).toEqual({ items: [seed.round], nextCursor: "page-two" });
    expect(new URL(requested).searchParams.get("companyId")).toBe("DEMO-UNIVERSITY");
  });

  it("returns an empty API catalogue for an unknown company", async () => {
    const fakeFetch: typeof fetch = () => Promise.resolve(new Response(JSON.stringify({ data: [], meta: { nextCursor: null } })));
    const provider = createApiGivingRoundProvider(createOcApiClient({ baseUrl: "https://example.test", groupKey: "test", fetch: fakeFetch }));
    expect(await provider.list({ companyId: "missing" })).toEqual({ items: [], nextCursor: null });
  });

  it("propagates API failures rather than pretending they are empty results", async () => {
    const fakeFetch: typeof fetch = () => Promise.resolve(new Response(JSON.stringify({ error: { code: "unauthorized", message: "Denied" } }), { status: 401 }));
    const provider = createApiGivingRoundProvider(createOcApiClient({ baseUrl: "https://example.test", groupKey: "test", fetch: fakeFetch }));
    await expect(provider.list()).rejects.toBeInstanceOf(OcApiError);
  });
});
