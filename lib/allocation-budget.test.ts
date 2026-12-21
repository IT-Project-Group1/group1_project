import { describe, expect, it } from "vitest";
import { allocationBudgetError } from "./allocation-budget";
import { parseEuros } from "./euro-cents";

describe("allocation budget enforcement", () => {
  it("accepts the exact limit and rejects one cent over it across multiple allocations", () => {
    expect(allocationBudgetError([5000000, 5000000], 10000000)).toBeNull();
    expect(allocationBudgetError([5000000, 5000001], 10000000)).toBe("budget-exceeded");
    expect(allocationBudgetError([parseEuros("100000,01")], 10000000)).toBe("budget-exceeded");
    expect(allocationBudgetError([], 0)).toBeNull();
  });
  it("rejects malformed, fractional, negative and unsafe amounts", () => {
    for (const value of ["", "1,000.00", "1e5", "1.001", "-1"]) expect(allocationBudgetError([parseEuros(value)], 10000000)).toBe("invalid-amount");
    for (const value of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) expect(allocationBudgetError([value], 10000000)).toBe("invalid-amount");
  });
});
