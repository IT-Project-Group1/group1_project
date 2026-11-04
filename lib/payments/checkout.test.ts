import { describe, expect, it } from "vitest";
import { clampAmountEur, MAX_AMOUNT_EUR } from "./checkout";

describe("clampAmountEur", () => {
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
