import { describe, expect, it } from "vitest";
import { createOcApiClient, OcApiError, type ApiTrace } from "./index";

interface Call {
  url: string;
  init: RequestInit | undefined;
}

/** A tiny fake fetch that records calls and replies with a fixed JSON body. */
function fakeFetch(status: number, body: unknown, headers?: Record<string, string>) {
  const calls: Call[] = [];
  const impl: typeof fetch = (input, init) => {
    calls.push({ url: input instanceof Request ? input.url : String(input), init });
    return Promise.resolve(new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers }));
  };
  return { impl, calls };
}

const headersOf = (call: Call | undefined) => (call?.init?.headers ?? {}) as Record<string, string>;
const listMeta = { requestId: "r1", simulated: false, nextCursor: "abc" };

describe("oc-api client", () => {
  it("sends the group key and filters, and returns the list envelope with nextCursor", async () => {
    const f = fakeFetch(200, { data: [], meta: listMeta });
    const api = createOcApiClient({ baseUrl: "https://example.test/", groupKey: "k", fetch: f.impl });
    const res = await api.donations.list({ initiativeId: "INI 1", limit: 5 });
    expect(res.meta.nextCursor).toBe("abc");
    expect(f.calls[0]?.url).toBe("https://example.test/v1/donations?initiativeId=INI+1&limit=5");
    expect(headersOf(f.calls[0])["X-OC-Group-Key"]).toBe("k");
  });

  it("does not send a key to /v1/health", async () => {
    const f = fakeFetch(200, { data: { status: "ok", service: "s", time: "t" }, meta: { requestId: "r", simulated: false } });
    const api = createOcApiClient({ baseUrl: "https://example.test", fetch: f.impl });
    await api.health();
    expect(headersOf(f.calls[0])["X-OC-Group-Key"]).toBeUndefined();
  });

  it("throws a typed error from the error envelope", async () => {
    const f = fakeFetch(401, { error: { code: "unauthorized", message: "bad key" }, meta: { requestId: "r2" } });
    const api = createOcApiClient({ baseUrl: "https://example.test", groupKey: "nope", fetch: f.impl });
    await expect(api.ngos.list()).rejects.toMatchObject({ status: 401, code: "unauthorized", requestId: "r2" });
  });

  it("exposes validation field errors", async () => {
    const fields = [{ field: "amountEur", message: "Too small" }];
    const f = fakeFetch(400, { error: { code: "validation_error", message: "bad", fields }, meta: { requestId: "r3" } });
    const api = createOcApiClient({ baseUrl: "https://example.test", groupKey: "k", fetch: f.impl });
    const err = await api.donations.create({ initiativeId: "INI-001", amountEur: 0 }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(OcApiError);
    expect((err as OcApiError).fields).toEqual(fields);
  });

  it("surfaces a 409 round_not_open and falls back to the X-Request-Id header", async () => {
    const f = fakeFetch(409, "{}", { "X-Request-Id": "req_header" });
    const api = createOcApiClient({ baseUrl: "https://example.test", groupKey: "k", fetch: f.impl });
    await expect(
      api.givingRounds.vote("GR-002", { employeeId: "e1", allocations: [{ ngoId: "NGO-001", votes: 3 }] }),
    ).rejects.toMatchObject({ status: 409, requestId: "req_header" });
    expect(f.calls[0]?.init?.body).toBe(JSON.stringify({ employeeId: "e1", allocations: [{ ngoId: "NGO-001", votes: 3 }] }));
  });

  it("rejects a 2xx without an envelope", async () => {
    const f = fakeFetch(200, "<html>proxy page</html>");
    const api = createOcApiClient({ baseUrl: "https://example.test", groupKey: "k", fetch: f.impl });
    await expect(api.ngos.list()).rejects.toMatchObject({ code: "bad_response" });
  });

  it("fails fast without a key and never calls the network", async () => {
    const f = fakeFetch(200, {});
    const api = createOcApiClient({ baseUrl: "https://example.test", fetch: f.impl });
    await expect(api.ngos.list()).rejects.toBeInstanceOf(OcApiError);
    expect(f.calls).toHaveLength(0);
  });

  it("redacts the key in traces", async () => {
    const f = fakeFetch(201, { data: { id: "d" }, meta: { requestId: "r", simulated: true } });
    const traces: ApiTrace[] = [];
    const api = createOcApiClient({
      baseUrl: "https://example.test",
      groupKey: "secret-key",
      fetch: f.impl,
      onTrace: (t) => traces.push(t),
    });
    await api.proofs.create({ content: "hello" });
    expect(JSON.stringify(traces)).not.toContain("secret-key");
  });
});
