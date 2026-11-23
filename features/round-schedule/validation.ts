import type { RoundSchedule } from "@/lib/round-timing";
export { validSchedule, decodeSchedule } from "@/lib/round-timing";

export function submissionState(schedule: RoundSchedule | null, now: number) {
  if (!schedule) return "unconfigured";
  if (schedule.proposalMode === "manual") return schedule.submissionsEnabled ? "open" : "closed";
  if (now >= schedule.proposalClosesAt) return "closed";
  if (!schedule.submissionsEnabled) return "paused";
  if (now < schedule.proposalOpensAt) return "upcoming";
  return "open";
}
export function toLocalInput(value: number | null): string {
  if (value === null) return "";
  const date = new Date(value);
  return new Date(value - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
