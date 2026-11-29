export interface ScheduleInput {
  activeRoundId?: string;
  roundTitle?: string;
  proposalBrief?: string;
  proposalSource?: "students" | "organisers";
  includeLegacyProposals?: boolean;
  proposalMode?: "manual";
  proposalOpensAt: number;
  proposalClosesAt: number;
  votingOpensAt: number | null;
  votingClosesAt: number | null;
}
export interface RoundSchedule extends ScheduleInput { submissionsEnabled: boolean; }

function validTime(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 253402300799999;
}
export function validSchedule(input: ScheduleInput): boolean {
  return (input.proposalMode === undefined || input.proposalMode === "manual")
    && (input.activeRoundId === undefined || (typeof input.activeRoundId === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(input.activeRoundId)))
    && (input.roundTitle === undefined || (typeof input.roundTitle === "string" && input.roundTitle.length >= 3 && input.roundTitle.length <= 120))
    && (input.proposalBrief === undefined || (typeof input.proposalBrief === "string" && input.proposalBrief.length <= 2000))
    && (input.includeLegacyProposals === undefined || typeof input.includeLegacyProposals === "boolean")
    && (input.proposalSource === undefined || input.proposalSource === "students" || input.proposalSource === "organisers")
    && validTime(input.proposalOpensAt) && validTime(input.proposalClosesAt)
    && input.proposalOpensAt < input.proposalClosesAt
    && ((input.votingOpensAt === null && input.votingClosesAt === null)
      || (validTime(input.votingOpensAt) && validTime(input.votingClosesAt)
        && (input.proposalMode === "manual" || input.votingOpensAt >= input.proposalClosesAt) && input.votingOpensAt < input.votingClosesAt));
}
export function decodeSchedule(value: Record<string, unknown> | undefined): RoundSchedule | null {
  if (!value) return null;
  const input = value as unknown as RoundSchedule;
  if (!validSchedule(input) || typeof input.submissionsEnabled !== "boolean") throw new Error("invalid_round_schedule");
  return { proposalOpensAt: input.proposalOpensAt, proposalClosesAt: input.proposalClosesAt,
    ...(input.activeRoundId !== undefined ? { activeRoundId: input.activeRoundId } : {}),
    ...(input.roundTitle !== undefined ? { roundTitle: input.roundTitle } : {}),
    ...(input.proposalBrief !== undefined ? { proposalBrief: input.proposalBrief } : {}),
    ...(input.proposalSource !== undefined ? { proposalSource: input.proposalSource } : {}),
    ...(input.includeLegacyProposals !== undefined ? { includeLegacyProposals: input.includeLegacyProposals } : {}),
    ...(input.proposalMode === "manual" ? { proposalMode: "manual" as const } : {}),
    votingOpensAt: input.votingOpensAt, votingClosesAt: input.votingClosesAt, submissionsEnabled: input.submissionsEnabled };
}

export function manualProposals(previous: RoundSchedule | null, enabled: boolean): RoundSchedule {
  return { ...previous, proposalMode: "manual", proposalOpensAt: 1, proposalClosesAt: 253402300799999,
    votingOpensAt: previous?.votingOpensAt ?? null, votingClosesAt: previous?.votingClosesAt ?? null,
    submissionsEnabled: enabled };
}

export function proposalCollectionActive(schedule: RoundSchedule, now: number): boolean {
  return schedule.proposalMode === "manual" ? schedule.submissionsEnabled : now < schedule.proposalClosesAt;
}
