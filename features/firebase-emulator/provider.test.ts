import { describe, expect, it } from "vitest";
import { createFixtureEmulatorDemoProvider } from "./fixture-provider";
import { createApiEmulatorDemoProvider } from "./api-provider";
describe("isolated emulator diagnostics", () => {
  it("requires a session, starts empty and isolates returned notes and provider instances", async () => {
    const provider = createFixtureEmulatorDemoProvider(), other = createFixtureEmulatorDemoProvider();
    await expect(provider.write()).rejects.toThrow("demo_sign_in_required");
    await expect(provider.read()).rejects.toThrow("demo_sign_in_required");
    await provider.signIn(); expect(await provider.read()).toEqual([]);
    const id = await provider.write(), copy = await provider.read(); copy.length = 0;
    expect(await provider.read()).toEqual([id]);
    await other.signIn(); expect(await other.read()).toEqual([]);
  });
  it("does not invent sandbox note endpoints", async () => {
    const provider = createApiEmulatorDemoProvider();
    await expect(provider.signIn()).rejects.toThrow("emulator_demo_api_unavailable");
    await expect(provider.write()).rejects.toThrow("emulator_demo_api_unavailable");
  });
});
