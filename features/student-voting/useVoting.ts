"use client";

import { useEffect, useState } from "react";
import { createVotingProvider } from "./client";
import type { VotingOverview } from "./provider";
import { onlineTesting } from "@/lib/config/environment";

export function useVoting(accountId: string | undefined, accountLoading: boolean, roundId?: string) {
  const [provider] = useState(createVotingProvider);
  const [overview, setOverview] = useState<VotingOverview | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [failed, setFailed] = useState(false), [version, setVersion] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const key = `${accountId ?? "guest"}:${roundId ?? "current"}`;
  useEffect(() => {
    if (accountLoading) return;
    let active = true, pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const data = await provider.load(roundId);
        if (active) { setOverview(data); setLoadedFor(key); setFailed(false); }
      } catch { if (active) { setLoadedFor(key); setFailed(true); } }
      finally { pending = false; }
    }
    void refresh();
    const timer = setInterval(() => { if (!onlineTesting() || !document.hidden) void refresh(); }, onlineTesting() ? 60000 : 10000);
    return () => { active = false; clearInterval(timer); };
  }, [provider, accountLoading, key, roundId, version]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return { provider, overview, failed, loading: accountLoading || loadedFor !== key, now, refresh: () => setVersion(value => value + 1) };
}
