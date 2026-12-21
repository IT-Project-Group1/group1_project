import { describe, expect, it } from "vitest";
import { accountDestination, validReturnRound } from "./destination";
describe("account flow destinations", () => {
  it("returns students to the requested ballot after authentication", () => {
    expect(accountDestination("participant", "summer-2026")).toEqual({ pathname: "/voting", query: { round: "summer-2026" } });
  });
  it("keeps organiser controls and default student browsing as the normal destinations", () => {
    expect(accountDestination("organiser", "summer-2026")).toBe("/voting");
    expect(accountDestination("participant")).toBe("/giving");
  });
  it("accepts only a bounded round identifier and never a redirect URL", () => {
    for (const value of ["https://example.org", "//example.org", "../round", "round?panel=new", "x".repeat(129), ["round"], null]) expect(validReturnRound(value)).toBeUndefined();
    expect(accountDestination("participant", "https://example.org")).toBe("/giving");
  });
});
