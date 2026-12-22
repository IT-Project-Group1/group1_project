import { afterEach, describe, expect, it, vi } from "vitest";
import { validateEnvironment, getPublicOnlineConfig } from "./environment";
afterEach(() => vi.unstubAllEnvs());
describe("environment separation", () => {
  it("defaults to the original local emulators", () => { expect(validateEnvironment({})).toBe("local"); expect(() => validateEnvironment({ emulators: "false" })).toThrow(); });
  it("rejects cloud project identifiers even if the local emulator flag is set", () => { expect(() => validateEnvironment({ mode: "local", emulators: "true", projectId: "group1-testing" })).toThrow("cloud project"); expect(validateEnvironment({ mode: "local", projectId: "demo-oc-innsbruck" })).toBe("local"); });
  it("rejects mixed and unexpected projects", () => { for (const projectId of [undefined, "demo-oc-innsbruck", "other"]) expect(() => validateEnvironment({ mode: "online-test", emulators: "false", projectId })).toThrow(); expect(() => validateEnvironment({ mode: "online-test", emulators: "true", projectId: "group1-testing" })).toThrow(); expect(() => validateEnvironment({ mode: "production" })).toThrow(); });
  it("accepts only explicit online testing configuration", () => expect(validateEnvironment({ mode: "online-test", emulators: "false", projectId: "group1-testing" })).toBe("online-test"));
  it("rejects missing public configuration before connecting", () => { vi.stubEnv("NEXT_PUBLIC_APP_ENV", "online-test"); vi.stubEnv("NEXT_PUBLIC_FIREBASE_EMULATORS", "false"); vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "group1-testing"); vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", ""); expect(getPublicOnlineConfig).toThrow("incomplete"); });
  it("refuses private Supabase keys in browser configuration and non-origin URLs", () => {
    const values = { NEXT_PUBLIC_APP_ENV: "online-test", NEXT_PUBLIC_FIREBASE_EMULATORS: "false", NEXT_PUBLIC_FIREBASE_PROJECT_ID: "group1-testing", NEXT_PUBLIC_FIREBASE_API_KEY: "synthetic-public", NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "group1-testing.firebaseapp.com", NEXT_PUBLIC_FIREBASE_APP_ID: "synthetic-app", NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "synthetic-sender", NEXT_PUBLIC_SUPABASE_URL: "https://synthetic.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "synthetic-private-key", NEXT_PUBLIC_APP_URL: "http://localhost:3002" };
    for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
    expect(getPublicOnlineConfig).toThrow("publishable key");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic-public-placeholder"); expect(getPublicOnlineConfig().projectId).toBe("group1-testing");
    for (const url of ["ftp://localhost", "https://example.test/other", "https://person@example.test", "https://example.test?token=x"]) { vi.stubEnv("NEXT_PUBLIC_APP_URL", url); expect(getPublicOnlineConfig).toThrow("origin"); }
  });
});
