import { afterEach, describe, expect, it, vi } from "vitest";
import { nextOutputDirectory } from "./build";
import { getServerEnvironment } from "./server";

afterEach(() => vi.unstubAllEnvs());
describe("hosted environment isolation", () => {
  it("refuses a Vercel build or backend accidentally configured as local", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "local");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_EMULATORS", "true");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "demo-oc-innsbruck");
    expect(() => nextOutputDirectory()).toThrow("explicit online");
    expect(() => getServerEnvironment()).toThrow("local administrative");
  });
  it("keeps Vercel's online output separate from local emulator output", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "online-test");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_EMULATORS", "false");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "group1-testing");
    expect(nextOutputDirectory()).toBe(".next-online-test");
  });
});
