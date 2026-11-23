"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Input } from "@/components/brand";
import { useRoundSchedule } from "./useRoundSchedule";
import { toLocalInput, validSchedule } from "./validation";

export function VotingWindow({ accountId }: { accountId: string }) {
  const t = useTranslations("Proposals.timeline");
  const { schedule, loading, failed, provider } = useRoundSchedule(accountId, false);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState<"saved" | "invalid" | "error" | null>(null);
  const lock = useRef(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const data = new FormData(event.currentTarget);
    const time = (key: string) => { const value = data.get(key); return typeof value === "string" ? new Date(value).getTime() : NaN; };
    const input = { ...(!schedule || schedule.proposalMode === "manual" ? { proposalMode: "manual" as const } : {}),
      proposalOpensAt: schedule?.proposalOpensAt ?? 1, proposalClosesAt: schedule?.proposalClosesAt ?? 253402300799999,
      votingOpensAt: time("votingOpensAt"), votingClosesAt: time("votingClosesAt") };
    if (!validSchedule(input)) { setNotice("invalid"); return; }
    lock.current = true; setBusy(true); setNotice(null);
    try { await provider.save(input); setNotice("saved"); }
    catch { setNotice("error"); }
    finally { lock.current = false; setBusy(false); }
  }
  return <section className="grid gap-4">
    <h3>{t("votingTitle")}</h3>
    {loading ? <p role="status">{t("loading")}</p> : failed ? <p role="alert">{t("error")}</p> :
      <form key={[schedule?.votingOpensAt, schedule?.votingClosesAt].join(":")} onSubmit={save} noValidate className="grid gap-4" aria-busy={busy}>
        <div className="grid gap-4 sm:grid-cols-2">{(["votingOpensAt", "votingClosesAt"] as const).map(key => <Input key={key} id={key} name={key} type="datetime-local" label={t(key)} required defaultValue={toLocalInput(schedule?.[key] ?? null)} disabled={busy} />)}</div>
        <div><Button type="submit" variant="secondary" disabled={busy}>{t(busy ? "working" : "saveVoting")}</Button></div>
      </form>}
    {notice && <p role={notice === "saved" ? "status" : "alert"}>{t(notice)}</p>}
  </section>;
}
