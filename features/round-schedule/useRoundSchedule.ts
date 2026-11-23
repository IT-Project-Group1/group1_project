"use client";
import { useEffect, useState } from "react";
import { createEmulatorScheduleProvider } from "./emulator-provider";
import type { RoundSchedule } from "./provider";

export function useRoundSchedule(accountId: string | undefined, accountLoading: boolean) {
  const [provider] = useState(createEmulatorScheduleProvider);
  const [schedule, setSchedule] = useState<RoundSchedule | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const key = accountId ?? "guest";
  useEffect(() => {
    if (accountLoading) return;
    return provider.watch(value => { setSchedule(value); setFailed(false); setLoadedFor(key); }, () => { setFailed(true); setLoadedFor(key); });
  }, [provider, key, accountLoading]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return { provider, schedule, failed, loading: accountLoading || loadedFor !== key, now };
}
