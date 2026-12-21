/** Shared by the actual funding calculation and the organiser's non-writing budget check. */
export function allocationBudgetError(amounts: number[], budgetCents: number): "invalid-amount" | "budget-exceeded" | null {
  if (!Number.isSafeInteger(budgetCents) || budgetCents < 0 || amounts.some(value => !Number.isSafeInteger(value) || value < 0)) return "invalid-amount";
  const total = amounts.reduce((sum, value) => sum + value, 0);
  return !Number.isSafeInteger(total) || total > budgetCents ? "budget-exceeded" : null;
}
