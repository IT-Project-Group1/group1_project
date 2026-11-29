import { describe, expect, it } from "vitest";
import { createFixtureAccountProvider } from "./fixture-provider";
import { createApiAccountProvider } from "./api-provider";
import { validateRegistration, validateSignIn } from "./validation";
import { roleForEmail } from "./policy";

const registration = { firstName: " Test ", lastName: " Account ", email: " owner@organisors.uibk.ac.at ", password: "Independent-password", consent: true };

describe("account eligibility and capacity", () => {
  it("requires names, an eligible email, password and consent", async () => {
    const provider = createFixtureAccountProvider();
    expect(await provider.current()).toBeNull();
    expect(validateRegistration({ firstName: " ", lastName: "", email: "invalid", password: "short", consent: false })).toEqual({ firstName: true, lastName: true, email: true, password: true, consent: true });
    expect(validateRegistration({ ...registration, firstName: "a".repeat(81) })).toEqual({ firstName: true });
    expect(validateRegistration({ ...registration, firstName: "Jos\u00e9", lastName: "O'Connor-Smith" })).toEqual({});
    await expect(provider.signUp({ ...registration, consent: false })).rejects.toThrow("invalid_registration");
  });
  it("uses exact domains and rejects suffixes, subdomains and other addresses", () => {
    expect(roleForEmail(" STUDENT@STUDENT.UIBK.AC.AT ")).toBe("participant");
    expect(roleForEmail(registration.email)).toBe("organiser");
    for (const email of ["a@uibk.ac.at", "a@organisers.uibk.ac.at", "a@sub.student.uibk.ac.at", "a@student.uibk.ac.at.evil.org", "a b@student.uibk.ac.at", "a@@student.uibk.ac.at"]) expect(roleForEmail(email)).toBeNull();
    expect(validateSignIn("a@student.uibk.ac.at", "password", "organiser")).toEqual({ email: true });
    expect(validateSignIn(registration.email, "")).toEqual({ password: true });
  });
  it("requires the registration email to match the selected account type", () => {
    expect(validateRegistration(registration, "organiser")).toEqual({});
    expect(validateRegistration(registration, "participant")).toEqual({ email: true });
    const student = { ...registration, email: "student@student.uibk.ac.at" };
    expect(validateRegistration(student, "participant")).toEqual({});
    expect(validateRegistration(student, "organiser")).toEqual({ email: true });
  });
  it("derives roles from email rather than registration order and trims names", async () => {
    const provider = createFixtureAccountProvider();
    expect((await provider.signUp({ ...registration, email: "first@student.uibk.ac.at" })).role).toBe("participant");
    const owner = await provider.signUp(registration);
    expect(owner).toMatchObject({ role: "organiser", firstName: "Test", lastName: "Account" });
    await expect(provider.signUp(registration)).rejects.toThrow("auth/email-already-in-use");
    expect((await provider.signUp({ ...registration, email: "second@organisors.uibk.ac.at" })).role).toBe("organiser");
    expect((await provider.signUp({ ...registration, email: "third@organisors.uibk.ac.at" })).role).toBe("organiser");
    await expect(provider.signUp({ ...registration, email: "fourth@organisors.uibk.ac.at" })).rejects.toMatchObject({ code: "account/organiser-limit" });
  });
  it("keeps student registration open beyond the former limit without using organiser places", async () => {
    const provider = createFixtureAccountProvider();
    for (let i = 0; i < 100; i++) await provider.signUp({ ...registration, email: `student${i}@student.uibk.ac.at` });
    const results = await Promise.allSettled(["a", "b"].map(name => provider.signUp({ ...registration, email: `${name}@student.uibk.ac.at` })));
    expect(results.filter(result => result.status === "fulfilled")).toHaveLength(2);
    await provider.signOut();
    await provider.signIn("student0@student.uibk.ac.at", registration.password);
    await expect(provider.signUp({ ...registration, email: "extra@student.uibk.ac.at" })).resolves.toMatchObject({ role: "participant" });
    expect((await provider.signUp(registration)).role).toBe("organiser");
  });
  it("allows only one registration to take the third organiser place", async () => {
    const provider = createFixtureAccountProvider();
    await provider.signUp(registration);
    await provider.signUp({ ...registration, email: "second@organisors.uibk.ac.at" });
    const results = await Promise.allSettled(["a", "b"].map(name => provider.signUp({ ...registration, email: `${name}@organisors.uibk.ac.at` })));
    expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
    expect(results.find(result => result.status === "rejected")).toMatchObject({ reason: { code: "account/organiser-limit" } });
  });
  it("signs in/out without changing capacity, exposes copies and notifies listeners", async () => {
    const provider = createFixtureAccountProvider();
    const changes: (string | null)[] = [];
    const stop = provider.subscribe(value => { changes.push(value?.email ?? null); }, () => {});
    const owner = await provider.signUp(registration);
    await provider.signOut();
    stop();
    await expect(provider.signIn(owner.email, "wrong-password")).rejects.toThrow("auth/invalid-credential");
    await expect(provider.signIn("foreign@example.org", "password")).rejects.toMatchObject({ code: "account/email-domain" });
    expect(await provider.signIn(owner.email, registration.password)).toEqual(owner);
    const current = await provider.current(); current!.role = "participant";
    expect((await provider.current())?.role).toBe("organiser");
    expect(changes).toEqual([null, "owner@organisors.uibk.ac.at", null]);
  });
  it("does not invent an account API on the sandbox", async () => {
    await expect(createApiAccountProvider().signUp(registration)).rejects.toThrow("account_api_unavailable");
  });
  it("saves only the signed-in user's trimmed names and restores them on sign-in", async () => {
    const provider = createFixtureAccountProvider();
    const owner = await provider.signUp(registration);
    const updates: string[] = [];
    const stop = provider.subscribe(value => { if (value) updates.push(value.firstName); }, () => {});
    const edited = await provider.updateName({ firstName: " New ", lastName: " Name " });
    expect(edited).toEqual({ ...owner, firstName: "New", lastName: "Name" });
    expect(updates).toEqual(["Test", "New"]);
    await provider.signOut();
    await expect(provider.updateName({ firstName: "No", lastName: "Session" })).rejects.toMatchObject({ code: "account/sign-in-required" });
    expect(await provider.signIn(owner.email, registration.password)).toEqual(edited);
    await expect(provider.updateName({ firstName: " ", lastName: "Valid" })).rejects.toThrow("invalid_profile_names");
    await expect(provider.updateName({ firstName: "a".repeat(81), lastName: "Valid" })).rejects.toThrow("invalid_profile_names");
    expect(await provider.current()).toEqual(edited);
    stop();
  });
});
