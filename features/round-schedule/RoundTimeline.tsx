"use client";

import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Badge, Button, Card } from "@/components/brand";
import type { useRoundSchedule } from "./useRoundSchedule";
import { submissionState } from "./validation";

export function RoundTimeline({ state, organiser, compact = false, children }: { state: ReturnType<typeof useRoundSchedule>; organiser: boolean; compact?: boolean; children?: ReactNode }) {
  const t = useTranslations("Proposals.timeline");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"changed" | "error" | null>(null);
  const lock = useRef(false);
  const { schedule, loading, failed, now, provider } = state;
  const open = submissionState(schedule, now) === "open";
  async function change(enabled: boolean) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice(null);
    try { await provider.setEnabled(enabled); setNotice("changed"); }
    catch { setNotice("error"); }
    finally { lock.current = false; setBusy(false); }
  }
  return <Card accent="yellow" className="grid gap-4" aria-busy={busy}>
    <h2>{t("title")}</h2>
    {loading ? <p role="status">{t("loading")}</p> : failed ? <p role="alert">{t("error")}</p> : <>
      <div><Badge tone={open ? "success" : "neutral"}>{t(open ? "states.open" : "states.closed")}</Badge></div>
      {!compact && <p className="m-0">{t(organiser ? "instructions" : "studentInstructions")}</p>}
      {organiser && <div className="flex flex-wrap gap-3">
        {compact ? <Button disabled={busy} onClick={() => void change(!open)}>{t(open ? "pause" : "enable")}</Button> : <>
          <Button disabled={busy || open} onClick={() => void change(true)}>{t("enable")}</Button>
          <Button variant="secondary" disabled={busy || (!open && !schedule?.submissionsEnabled)} onClick={() => void change(false)}>{t("pause")}</Button>
        </>}
      </div>}
    </>}
    {notice && <p role={notice === "changed" ? "status" : "alert"}>{t(notice)}</p>}
    {children}
  </Card>;
}
