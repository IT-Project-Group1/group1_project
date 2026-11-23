import { describe, expect, it } from "vitest";
import type { AccountSession } from "@/lib/account";
import { createFixtureScheduleProvider } from "./fixture-provider";
import { createApiScheduleProvider } from "./api-provider";
import { decodeSchedule, submissionState, toLocalInput, validSchedule } from "./validation";

const owner: AccountSession = { id: "owner", email: "owner@organisors.uibk.ac.at", firstName: "Test", lastName: "Owner", role: "organiser" };
const dates = { proposalOpensAt: 1000, proposalClosesAt: 2000, votingOpensAt: 2000, votingClosesAt: 3000 };

describe("organiser round timetable", () => {
  it("opens and closes manually regardless of old proposal dates and retains voting settings", async () => {
    const provider = createFixtureScheduleProvider(() => owner, { ...dates, submissionsEnabled: false });
    await provider.setEnabled(true);
    const open = (await provider.current())!;
    expect(open.proposalMode).toBe("manual");
    expect(open.votingOpensAt).toBe(dates.votingOpensAt);
    expect(submissionState(open, 5000)).toBe("open");
    expect(decodeSchedule({ ...open })).toEqual(open);
    await provider.setEnabled(false);
    expect(submissionState(await provider.current(), 1500)).toBe("closed");
    await provider.setEnabled(true);
    expect(submissionState(await provider.current(), 1500)).toBe("open");
  });
  it("starts unconfigured and closed, with no fabricated timeline", async () => {
    const provider = createFixtureScheduleProvider(() => owner);
    expect(await provider.current()).toBeNull();
    expect(submissionState(null, 1500)).toBe("unconfigured");
    await provider.setEnabled(true);
    expect(submissionState(await provider.current(), Date.now())).toBe("open");
    await provider.setEnabled(false);
    expect(submissionState(await provider.current(), Date.now())).toBe("closed");
  });
  it("saves dates paused, supports explicit enable/pause and keeps enable state on date edits", async () => {
    const provider = createFixtureScheduleProvider(() => owner);
    await provider.save(dates);
    expect(submissionState(await provider.current(), 1500)).toBe("paused");
    await provider.setEnabled(true);
    await provider.save({ ...dates, votingClosesAt: 4000 });
    expect((await provider.current())?.submissionsEnabled).toBe(true);
    await provider.setEnabled(false);
    expect(submissionState(await provider.current(), 1500)).toBe("closed");
  });
  it("opens inclusively at the start and closes exclusively at the deadline", () => {
    const schedule = { ...dates, submissionsEnabled: true };
    expect(submissionState(schedule, 999)).toBe("upcoming");
    expect(submissionState(schedule, 1000)).toBe("open");
    expect(submissionState(schedule, 1999)).toBe("open");
    expect(submissionState(schedule, 2000)).toBe("closed");
    expect(submissionState(schedule, 5000)).toBe("closed");
  });
  it("requires ordered proposal dates and optional paired, later voting dates", () => {
    expect(validSchedule(dates)).toBe(true);
    expect(validSchedule({ ...dates, votingOpensAt: null, votingClosesAt: null })).toBe(true);
    for (const input of [
      { ...dates, proposalOpensAt: NaN }, { ...dates, proposalClosesAt: 1000 },
      { ...dates, votingOpensAt: 1999 }, { ...dates, votingClosesAt: 2000 },
      { ...dates, votingOpensAt: null }, { ...dates, votingClosesAt: null },
      { ...dates, proposalOpensAt: -1 }, { ...dates, proposalClosesAt: 1999.5 },
      { ...dates, votingClosesAt: 253402300800000 },
    ]) expect(validSchedule(input)).toBe(false);
  });
  it("refuses students and guests without changing the stored schedule", async () => {
    let account: AccountSession | null = owner;
    const provider = createFixtureScheduleProvider(() => account);
    await provider.save(dates);
    for (const next of [null, { ...owner, role: "participant" as const }]) {
      account = next;
      await expect(provider.save({ ...dates, proposalClosesAt: 1500 })).rejects.toThrow("schedule_organiser_required");
      await expect(provider.setEnabled(true)).rejects.toThrow("schedule_organiser_required");
    }
    expect(await provider.current()).toEqual({ ...dates, submissionsEnabled: false });
  });
  it("rejects invalid saves atomically and exposes copies to readers/listeners", async () => {
    const provider = createFixtureScheduleProvider(() => owner);
    await provider.save(dates);
    await expect(provider.save({ ...dates, votingOpensAt: null })).rejects.toThrow("invalid_round_schedule");
    const copy = await provider.current(); copy!.proposalClosesAt = 1;
    const changes: boolean[] = [];
    const stop = provider.watch(value => { changes.push(value!.submissionsEnabled); value!.proposalClosesAt = 1; }, () => {});
    await provider.setEnabled(true); stop(); await provider.setEnabled(false);
    expect(changes).toEqual([false, true]);
    expect((await provider.current())?.proposalClosesAt).toBe(253402300799999);
  });
  it("detects invalid stored schedules instead of silently opening submissions", () => {
    expect(decodeSchedule(undefined)).toBeNull();
    expect(() => decodeSchedule({ ...dates, submissionsEnabled: "yes" })).toThrow("invalid_round_schedule");
    expect(() => decodeSchedule({ ...dates, proposalClosesAt: 0, submissionsEnabled: true })).toThrow();
  });
  it("round-trips local minute inputs without shifting their timezone", () => {
    const time = new Date(2026, 10, 18, 15, 30).getTime();
    expect(new Date(toLocalInput(time)).getTime()).toBe(time);
    expect(toLocalInput(null)).toBe("");
  });
  it("does not invent a persisted scheduling endpoint on the sandbox", async () => {
    const provider = createApiScheduleProvider();
    await expect(provider.current()).rejects.toThrow("schedule_api_unavailable");
    await expect(provider.save(dates)).rejects.toThrow("schedule_api_unavailable");
    await expect(provider.setEnabled(true)).rejects.toThrow("schedule_api_unavailable");
  });
});
