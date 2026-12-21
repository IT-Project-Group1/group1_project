import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({ load: vi.fn(), cast: vi.fn() }));
vi.mock("./public-server", async importOriginal => ({ ...await importOriginal<typeof import("./public-server")>(), loadPublicVoting: mocks.load, castPublicVote: mocks.cast }));
vi.mock("./server-rest", async importOriginal => ({ ...await importOriginal<typeof import("./server-rest")>(), createVotingAdminStore: () => ({}) }));
import { GET, POST } from "@/app/api/voting/public/route";
import { VotingServerError } from "./server-rest";
import { publicVotingRequest } from "./public-client";

const origin = "http://localhost:3001", browser = "11111111-1111-4111-8111-111111111111";
describe("public voting HTTP boundary", () => {
  beforeEach(() => { vi.resetAllMocks(); });
  it("sets a private HttpOnly browser cookie and reuses it on reload", async () => {
    mocks.load.mockResolvedValue({ round: { id: "round" }, ballot: null, results: null });
    const first = await GET(new NextRequest(origin + "/api/voting/public?round=round"));
    const cookie = first.cookies.get("oc-public-voter");
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/api/voting/public" });
    expect(first.headers.get("cache-control")).toBe("private, no-store");
    expect(first.headers.get("vary")).toBe("Cookie");
    await GET(new NextRequest(origin + "/api/voting/public?round=round", { headers: { Cookie: `oc-public-voter=${cookie!.value}` } }));
    expect(mocks.load.mock.calls[1][2]).toBe(cookie!.value);
    const secure = await GET(new NextRequest("https://example.test/api/voting/public?round=round"));
    expect(secure.cookies.get("oc-public-voter")?.secure).toBe(true);
  });
  it("rejects cross-origin, non-JSON and oversized writes before data access", async () => {
    const cases: Record<string, string>[] = [{ Origin: "http://other.test", "Content-Type": "application/json" }, { Origin: origin, "Content-Type": "text/plain" }, { Origin: origin, "Content-Type": "application/json", "Content-Length": "20000" }];
    for (const headers of cases) {
      const response = await POST(new NextRequest(origin + "/api/voting/public", { method: "POST", headers, body: "{}" }));
      expect(response.status).toBeGreaterThanOrEqual(400);
    }
    expect(mocks.cast).not.toHaveBeenCalled();
  });
  it("passes only the browser cookie to the ballot service and preserves domain error codes", async () => {
    mocks.cast.mockResolvedValueOnce({ choices: ["a"], castAt: 100 });
    const request = () => new NextRequest(origin + "/api/voting/public", { method: "POST", headers: { Origin: origin, "Content-Type": "application/json", Cookie: `oc-public-voter=${browser}` }, body: JSON.stringify({ roundId: "round", choices: ["a"] }) });
    expect((await POST(request())).status).toBe(200);
    expect(mocks.cast).toHaveBeenLastCalledWith({}, { roundId: "round", choices: ["a"] }, browser);
    mocks.cast.mockRejectedValueOnce(new VotingServerError("already-voted", 409));
    const repeat = await POST(request());
    expect(repeat.status).toBe(409); expect(await repeat.json()).toEqual({ error: { code: "already-voted" } });
  });
  it("accepts a same-origin request through the computer's network address", async () => {
    mocks.cast.mockResolvedValue({ choices: ["a"], castAt: 100 });
    const request = new NextRequest(origin + "/api/voting/public", { method: "POST", headers: {
      Host: "192.0.2.10:3001", Origin: "http://192.0.2.10:3001", "Content-Type": "application/json", Cookie: `oc-public-voter=${browser}`,
    }, body: JSON.stringify({ roundId: "round", choices: ["a"] }) });
    expect((await POST(request)).status).toBe(200);
  });
  it("uses same-origin cookies and reports public endpoint failures", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(JSON.stringify({ ballot: null })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "already-voted" } }), { status: 409 }));
    await publicVotingRequest("round", undefined, fetcher);
    expect(fetcher.mock.calls[0][1]).toMatchObject({ credentials: "same-origin", cache: "no-store", method: "GET" });
    await expect(publicVotingRequest("round", ["a"], fetcher)).rejects.toMatchObject({ code: "already-voted" });
    expect(fetcher.mock.calls[1][1]).toMatchObject({ method: "POST", body: JSON.stringify({ roundId: "round", choices: ["a"] }) });
  });
});
