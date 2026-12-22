import { afterEach, describe, expect, it, vi } from "vitest";
import { checkOrigin, readJson, errorResponse } from "./http";
import { AccessError } from "./admin";
afterEach(() => vi.unstubAllEnvs());
describe("backend request boundary", () => {
  it("allows explicit local origins and rejects unrelated hosts", () => { vi.stubEnv("NEXT_PUBLIC_APP_ENV", "local"); vi.stubEnv("NEXT_PUBLIC_FIREBASE_EMULATORS", "true"); expect(() => checkOrigin(new Request("http://localhost:3001/api", { headers: { Origin: "http://localhost:3001" } }))).not.toThrow(); expect(() => checkOrigin(new Request("http://localhost:3001/api", { headers: { Origin: "https://unrelated.example" } }))).toThrow("origin-denied"); });
  it("rejects oversized streamed bodies without relying on content-length", async () => { const request = new Request("https://testing.example", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: "x".repeat(20000) }) }); await expect(readJson(request)).rejects.toThrow("request-too-large"); });
  it("rejects malformed, array and non-JSON inputs", async () => { for (const body of ["[1,2]", "null", "not json"]) await expect(readJson(new Request("https://testing.example", { method: "POST", headers: { "Content-Type": "application/json" }, body }))).rejects.toThrow("invalid-request"); });
  it("returns only safe application error codes", async () => { const response = errorResponse(new AccessError("sign-in-required", 401)); expect(response.status).toBe(401); expect(await response.json()).toEqual({ error: { code: "sign-in-required" } }); expect(response.headers.get("Cache-Control")).toBe("no-store"); });
});
