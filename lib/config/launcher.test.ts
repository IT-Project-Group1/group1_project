import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("node:fs", () => ({ readFileSync: vi.fn() }));
import { readFileSync } from "node:fs";
import { onlineLaunchEnvironment, onlineBuildEnvironment } from "./launcher.mjs";
afterEach(() => vi.unstubAllEnvs());
describe("explicit online launcher", () => {
  it("loads the separate file, preserves the default environment and clears emulator endpoints", () => {
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_EMULATORS", "true"); vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080");
    vi.mocked(readFileSync).mockReturnValue("NEXT_PUBLIC_APP_ENV=online-test\nNEXT_PUBLIC_FIREBASE_EMULATORS=false\nNEXT_PUBLIC_FIREBASE_PROJECT_ID=group1-testing\n");
    const env = onlineLaunchEnvironment(new URL("file:///workspace/"));
    expect(env.NEXT_PUBLIC_FIREBASE_EMULATORS).toBe("false"); expect(env.FIRESTORE_EMULATOR_HOST).toBe(""); expect(process.env.NEXT_PUBLIC_FIREBASE_EMULATORS).toBe("true");
    expect(readFileSync).toHaveBeenLastCalledWith(new URL("file:///workspace/.env.online-test.local"), "utf8");
    expect(env.OC_GROUP_KEY).toBe(""); expect(env.NEXT_PUBLIC_PRIVY_APP_ID).toBe("");
  });
  it("rejects accidentally supplied local configuration", () => { vi.mocked(readFileSync).mockReturnValue("NEXT_PUBLIC_FIREBASE_EMULATORS=true"); expect(() => onlineLaunchEnvironment(new URL("file:///workspace/"))).toThrow("inconsistent"); });
  it("keeps public build settings while excluding server credentials from build processes", () => {
    const source = { NEXT_PUBLIC_APP_ENV: "online-test", FIREBASE_ADMIN_PRIVATE_KEY: "synthetic-not-a-private-key", SUPABASE_SECRET_KEY: "synthetic-not-a-storage-secret", ORGANISER_SETUP_INVITES_JSON: "synthetic-private-invitations" };
    const build = onlineBuildEnvironment(source);
    expect(build.NEXT_PUBLIC_APP_ENV).toBe("online-test"); expect(build.FIREBASE_ADMIN_PRIVATE_KEY).toBe(""); expect(build.SUPABASE_SECRET_KEY).toBe(""); expect(build.ORGANISER_SETUP_INVITES_JSON).toBe(""); expect(source.FIREBASE_ADMIN_PRIVATE_KEY).toBe("synthetic-not-a-private-key");
  });
});
