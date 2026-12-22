import { beforeEach, describe, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ original: "", exists: false, writes: vi.fn() }));
vi.mock("node:fs", () => ({ readFileSync: () => fake.original, writeFileSync: fake.writes, mkdirSync: vi.fn(), existsSync: () => fake.exists }));
import { prepareOrganiserInvitations } from "./organiser-invitations.mjs";

beforeEach(() => {
  fake.original = "NEXT_PUBLIC_APP_ENV=online-test\nNEXT_PUBLIC_FIREBASE_PROJECT_ID=group1-testing\nNEXT_PUBLIC_FIREBASE_EMULATORS=false\nFIREBASE_ADMIN_PRIVATE_KEY=synthetic-preserved-value\nORGANISER_SETUP_INVITES_JSON=\n";
  fake.exists = false; fake.writes.mockClear();
});
describe("protected organiser invitation setup", () => {
  it("writes two bound random tokens in the actual dotenv format without returning tokens", () => {
    const result = prepareOrganiserInvitations(new URL("file:///workspace/"), ["first@organisors.uibk.ac.at", "second@organisors.uibk.ac.at"]);
    expect(result).toEqual({ created: 2, protectedCopy: ".secrets/organiser-invitations.json" });
    const invitations = JSON.parse(String(fake.writes.mock.calls[0][1]));
    expect(invitations).toHaveLength(2); expect(invitations[0].token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(invitations[0].token).not.toBe(invitations[1].token);
    const updated = String(fake.writes.mock.calls[1][1]);
    expect(updated).toContain("FIREBASE_ADMIN_PRIVATE_KEY=synthetic-preserved-value\n");
    expect(updated).toContain(`ORGANISER_SETUP_INVITES_JSON='${JSON.stringify(invitations)}'`);
  });
  it("refuses an existing secret copy or malformed/duplicate addresses", () => {
    fake.exists = true;
    expect(() => prepareOrganiserInvitations(new URL("file:///workspace/"), ["first@organisors.uibk.ac.at", "second@organisors.uibk.ac.at"])).toThrow("already exist");
    expect(() => prepareOrganiserInvitations(new URL("file:///workspace/"), ["first@organsors.uibk.ac.at", "second@organisors.uibk.ac.at"])).toThrow("eligible");
    expect(fake.writes).not.toHaveBeenCalled();
  });
});
