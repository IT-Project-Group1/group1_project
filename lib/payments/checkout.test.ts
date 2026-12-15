import { describe, expect, it } from "vitest";
import { clampAmountEur, isLocale, MAX_AMOUNT_EUR } from "./checkout";

describe("clampAmountEur", () => {
  it("keeps supported checkout return locales and rejects arbitrary redirect paths", () => {
    for (const locale of ["en", "nl", "de-AT"]) expect(isLocale(locale)).toBe(true);
    for (const locale of ["de", "fr", "../en", "https://example.org", null]) expect(isLocale(locale)).toBe(false);
  });
  it("clamps and rounds", () => {
    expect(clampAmountEur(0)).toBe(1);
    expect(clampAmountEur(100000)).toBe(MAX_AMOUNT_EUR);
    expect(clampAmountEur("12.345")).toBe(12.35);
  });
  it("falls back to 10 for junk", () => {
    expect(clampAmountEur("abc")).toBe(10);
    expect(clampAmountEur(undefined)).toBe(10);
  });
});
