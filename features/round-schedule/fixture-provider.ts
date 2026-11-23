import type { AccountSession } from "@/lib/account";
import type { RoundSchedule, RoundScheduleProvider } from "./provider";
import { validSchedule } from "./validation";
import { manualProposals } from "@/lib/round-timing";

export function createFixtureScheduleProvider(session: () => AccountSession | null, initial: RoundSchedule | null = null): RoundScheduleProvider {
  let schedule = initial ? { ...initial } : null;
  const listeners = new Set<(value: RoundSchedule | null) => void>();
  const copy = () => schedule ? { ...schedule } : null;
  const emit = () => listeners.forEach(next => next(copy()));
  function authorise() { if (session()?.role !== "organiser") throw new Error("schedule_organiser_required"); }
  return {
    current: () => Promise.resolve(copy()),
    watch(next) { listeners.add(next); next(copy()); return () => { listeners.delete(next); }; },
    save(input) {
      try { authorise(); if (!validSchedule(input)) throw new Error("invalid_round_schedule"); }
      catch (error) { return Promise.reject(error instanceof Error ? error : new Error("invalid_round_schedule")); }
      schedule = { ...schedule, ...input, submissionsEnabled: schedule?.submissionsEnabled ?? false };
      emit(); return Promise.resolve();
    },
    setEnabled(enabled) {
      try { authorise(); if (typeof enabled !== "boolean") throw new Error("invalid_round_schedule"); }
      catch (error) { return Promise.reject(error instanceof Error ? error : new Error("invalid_round_schedule")); }
      schedule = manualProposals(schedule, enabled);
      emit(); return Promise.resolve();
    },
  };
}
