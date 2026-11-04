import { describe, expect, it } from "vitest";
import { createOcApiClient } from "@/lib/oc-api";
import { createApiNgoProvider } from "./api-provider";
import { createFixtureNgoProvider } from "./fixture-provider";

describe("NgoProvider implementations", () => {
  it("fixture provider returns API-shaped (camelCase, id) NGOs and pages like the API", async () => {
    const p = createFixtureNgoProvider();
    const page = await p.list({ limit: 3 });
    expect(page.items).toHaveLength(3);
    expect(page.nextCursor).toBe("3");
    const first = page.items[0];
    expect(first).toBeDefined();
    expect(Object.keys(first!).sort()).toEqual(["contactEmail", "country", "iban", "id", "kybStatus", "name"]);
    expect((await p.get(first!.id))?.name).toBe(first!.name);
    expect(await p.get("NGO-DOES-NOT-EXIST")).toBeUndefined();

    const last = await p.list({ limit: 100 });
    expect(last.nextCursor).toBeNull();
  });

  it("api provider maps the envelope and turns 404 into undefined", async () => {
    const fetchImpl: typeof fetch = (input) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url.endsWith("/v1/ngos/missing")) {
        return Promise.resolve(
          new Response(JSON.stringify({ error: { code: "not_found", message: "no" }, meta: { requestId: "r" } }), { status: 404 }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: [], meta: { requestId: "r", simulated: false, nextCursor: null } }), { status: 200 }),
      );
    };
    const p = createApiNgoProvider(createOcApiClient({ baseUrl: "https://example.test", groupKey: "k", fetch: fetchImpl }));
    expect(await p.list()).toEqual({ items: [], nextCursor: null });
    expect(await p.get("missing")).toBeUndefined();
  });
});
