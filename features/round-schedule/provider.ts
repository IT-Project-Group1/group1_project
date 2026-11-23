import type { RoundSchedule, ScheduleInput } from "@/lib/round-timing";
export type { RoundSchedule, ScheduleInput } from "@/lib/round-timing";
export interface RoundScheduleProvider {
  current(): Promise<RoundSchedule | null>;
  watch(next: (schedule: RoundSchedule | null) => void, error: () => void): () => void;
  save(input: ScheduleInput): Promise<void>;
  setEnabled(enabled: boolean): Promise<void>;
}
