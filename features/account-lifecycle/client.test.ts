import { afterEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ user: null as null | { email?: string; getIdTokenResult: () => Promise<{ claims: { auth_time?: number } }>; getIdToken: () => Promise<string> } }));
vi.mock("@/lib/firebase/client", () => ({ getDemoServices: () => ({ auth: { currentUser: mock.user } }) }));
import { authenticationIsRecent, finishDeletion } from "./client";
afterEach(() => { vi.unstubAllGlobals(); mock.user = null; });
it("accepts a recently authenticated session without requesting its password again", async () => {
  mock.user = { getIdTokenResult: () => Promise.resolve({ claims: { auth_time: Math.floor(Date.now() / 1000) } }), getIdToken: () => Promise.resolve("synthetic") };
  expect(await authenticationIsRecent()).toBe(true);
});
it("requires reauthentication for an expired or missing authentication time", async () => {
  mock.user = { getIdTokenResult: () => Promise.resolve({ claims: { auth_time: 1 } }), getIdToken: () => Promise.resolve("synthetic") };
  expect(await authenticationIsRecent()).toBe(false);
  mock.user.getIdTokenResult = () => Promise.resolve({ claims: {} });
  expect(await authenticationIsRecent()).toBe(false);
});
it("refuses an absent session before starting self-deletion", async () => {
  await expect(authenticationIsRecent()).rejects.toThrow("sign-in-required");
});
it("can finish an authorised deletion after the Firebase session is gone", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ complete: false })).mockResolvedValueOnce(Response.json({ complete: true }));
  vi.stubGlobal("fetch", fetcher);
  await finishDeletion({ jobId: "synthetic-job", receipt: "synthetic-private-capability" });
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher.mock.calls[0][1]?.headers).not.toHaveProperty("Authorization");
});
