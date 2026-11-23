import type { AccountRole } from "./provider";

export const ACCOUNT_DOMAINS = { participant: "student.uibk.ac.at", organiser: "organisors.uibk.ac.at" } as const;
export const ACCOUNT_LIMITS = { participant: 20, organiser: 2 } as const;
export const REGISTRATION_VERSION = 1;

export function normaliseEmail(email: string) { return email.trim().toLowerCase(); }

export function roleForEmail(email: string): AccountRole | null {
  const address = normaliseEmail(email);
  if (address.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(address)) return null;
  const domain = address.slice(address.lastIndexOf("@") + 1);
  return domain === ACCOUNT_DOMAINS.participant ? "participant" : domain === ACCOUNT_DOMAINS.organiser ? "organiser" : null;
}

export function validName(value: unknown) { return typeof value === "string" && value.trim().length >= 1 && value.trim().length <= 80; }

export class AccountPolicyError extends Error {
  constructor(readonly code: string) { super(code); this.name = "AccountPolicyError"; }
}

export function capacityError(role: AccountRole) {
  return new AccountPolicyError(role === "participant" ? "account/student-limit" : "account/organiser-limit");
}
