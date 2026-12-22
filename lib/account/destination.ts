import type { AccountRole } from "./provider";

export function validReturnRound(value: unknown): string | undefined {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value) ? value : undefined;
}
export function accountDestination(role: AccountRole, requestedRound?: string) {
  if (role === "applicant") return "/organiser-requests";
  const round = validReturnRound(requestedRound);
  if (role === "participant" && round) return { pathname: "/voting", query: { round } };
  return role === "participant" ? "/giving" : "/voting";
}
