import type { ProposalRound } from "./provider";

type Destination = { pathname: "/results" | "/voting" | "/public-voting" | "/sign-in"; query?: { round: string; role?: "student" } };
export interface RoundAction { label: "results" | "vote" | "signIn" | "manage" | "pending" | "notOpen" | "scheduled"; href?: Destination; }
/** Publication gates results; an individual published proposal does not imply published results. */
export function proposalRoundAction(round: ProposalRound | undefined, now: number, role?: "participant" | "organiser" | "applicant", currentRoundId?: string): RoundAction | null {
  if (!round || round.deletionPending || !round.status) return null;
  if (round.status === "published") return { label: "results", href: { pathname: "/results", query: { round: round.id } } };
  if (round.status === "closed" || (round.status === "open" && round.closesAt !== undefined && now >= round.closesAt)) return { label: "pending" };
  if (round.status !== "open" || round.closesAt === undefined) return { label: "notOpen" };
  if (now < round.opensAt) return { label: "scheduled" };
  if (role === "organiser" && round.id === currentRoundId) return { label: "manage", href: { pathname: "/voting" } };
  if (round.audience === "public") return { label: "vote", href: { pathname: "/public-voting", query: { round: round.id } } };
  if (!role) return { label: "signIn", href: { pathname: "/sign-in", query: { role: "student", round: round.id } } };
  return { label: "vote", href: { pathname: "/voting", query: { round: round.id } } };
}
