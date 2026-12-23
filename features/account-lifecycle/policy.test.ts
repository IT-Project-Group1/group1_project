import { describe, expect, it } from "vitest";
import { eligibleInvitationEmail, permittedAdministrativeAction, recentAuthentication } from "./policy";
import { digest, equalDigest } from "./control";
describe("account lifecycle trust boundaries", () => {
  it("requires authentication within five minutes and rejects future or absent times", () => {
    expect(recentAuthentication(1000, 1300000)).toBe(true);
    expect(recentAuthentication(1000, 1301000)).toBe(false);
    expect(recentAuthentication(undefined, 1300000)).toBe(false);
    expect(recentAuthentication(1500, 1300000)).toBe(false);
  });
  it("requires explicitly authorised demonstration identities instead of trusting arbitrary domains", () => {
    expect(eligibleInvitationEmail("demo@organisors.uibk.ac.at")).toBe(true);
    expect(eligibleInvitationEmail("demo@student.uibk.ac.at")).toBe(false);
    expect(eligibleInvitationEmail("demo@organisors.uibk.ac.at.evil.test")).toBe(false);
  });
  it("protects owners and prevents ordinary organisers taking over accounts", () => {
    for (const action of ["suspend", "demote", "delete", "password-link", "reactivate"]) expect(permittedAdministrativeAction(false, true, false, action)).toBe(false);
    expect(permittedAdministrativeAction(false, false, false, "password-link")).toBe(false);
    expect(permittedAdministrativeAction(false, false, false, "delete")).toBe(false);
    expect(permittedAdministrativeAction(true, false, false, "delete")).toBe(true);
    expect(permittedAdministrativeAction(false, false, true, "demote")).toBe(false);
  });
  it("compares only correctly sized recovery hashes", () => {
    expect(equalDigest(digest("one"), digest("one"))).toBe(true);
    expect(equalDigest(digest("one"), digest("two"))).toBe(false);
    expect(equalDigest("", "")).toBe(false);
  });
});
