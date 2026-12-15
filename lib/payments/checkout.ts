export const MIN_AMOUNT_EUR = 1;
export const MAX_AMOUNT_EUR = 500;

/** Keeps a user-supplied amount inside the sandbox range; falls back to 10. */
export function clampAmountEur(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 10;
  return Math.min(MAX_AMOUNT_EUR, Math.max(MIN_AMOUNT_EUR, Math.round(n * 100) / 100));
}

export function isLocale(value: unknown): value is "en" | "nl" | "de-AT" {
  return value === "en" || value === "nl" || value === "de-AT";
}
