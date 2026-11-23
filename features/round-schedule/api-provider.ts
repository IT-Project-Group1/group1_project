import type { RoundScheduleProvider } from "./provider";

/** The supplied stateless sandbox has no persisted organiser schedule endpoint. */
export function createApiScheduleProvider(): RoundScheduleProvider {
  const unavailable = () => Promise.reject(new Error("schedule_api_unavailable"));
  return { current: unavailable, save: unavailable, setEnabled: unavailable, watch(_next, error) { error(); return () => {}; } };
}
