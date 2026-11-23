import { describe, expect, it } from "vitest";
import { createFixtureAccountProvider } from "./fixture-provider";
import { AccountRoleMismatchError, signInForRole } from "./role-sign-in";

async function setup() {
  const provider = createFixtureAccountProvider();
  const password = "Account-role-test-password";
  await provider.signUp({ email: "owner@organisors.uibk.ac.at", password, firstName: "Test", lastName: "Account", consent: true });
  await provider.signUp({ email: "student@student.uibk.ac.at", password, firstName: "Test", lastName: "Account", consent: true });
  await provider.signOut();
  return { provider, password };
}

describe("role-specific sign-in", () => {
  it("accepts the stored organiser and student roles in their respective login portals", async () => {
    const { provider, password } = await setup();
    expect((await signInForRole(provider, "owner@organisors.uibk.ac.at", password, "organiser")).role).toBe("organiser");
    expect((await signInForRole(provider, "student@student.uibk.ac.at", password, "participant")).role).toBe("participant");
  });
  it("does not grant organiser permissions to a student and ends the mismatched session", async () => {
    const { provider, password } = await setup();
    await expect(signInForRole(provider, "student@student.uibk.ac.at", password, "organiser")).rejects.toBeInstanceOf(AccountRoleMismatchError);
    expect(await provider.current()).toBeNull();
    expect((await signInForRole(provider, "student@student.uibk.ac.at", password)).role).toBe("participant");
  });
  it("requires an organiser to switch accounts for the student portal", async () => {
    const { provider, password } = await setup();
    await expect(signInForRole(provider, "owner@organisors.uibk.ac.at", password, "participant")).rejects.toMatchObject({ code: "account/role-mismatch" });
    expect(await provider.current()).toBeNull();
  });
  it("propagates incorrect credentials without treating them as a role mismatch", async () => {
    const { provider } = await setup();
    await expect(signInForRole(provider, "owner@organisors.uibk.ac.at", "incorrect", "organiser")).rejects.toThrow("auth/invalid-credential");
    expect(await provider.current()).toBeNull();
  });
});
