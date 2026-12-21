"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge, Button, Card } from "@/components/brand";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Link } from "@/i18n/routing";
import type { VotingProvider, VotingStatus } from "./provider";

export function RoundHistory({ history, organiser, provider, changed, mode = "results", emptyDraftId }: {
  history: { id: string; title: string; status?: VotingStatus; deletionPending?: boolean }[]; organiser: boolean; provider: VotingProvider;
  changed: () => void; mode?: "results" | "details" | "records"; emptyDraftId?: string;
}) {
  const t = useTranslations("Voting");
  const [selected, setSelected] = useState<{ id: string; title: string; empty?: boolean } | null>(null);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState<string | null>(null);
  const lock = useRef(false);
  async function remove() {
    if (!selected || !organiser || mode !== "records" || lock.current) return;
    lock.current = true; setBusy(true); setNotice(null);
    try {
      await provider.manage(selected.empty ? "delete-empty" : "delete", selected.id);
      setNotice("roundDeleted");
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "round-delete-incomplete";
      setNotice(t.has(`errors.${code}`) ? `errors.${code}` : "errors.round-delete-incomplete");
    } finally { lock.current = false; setBusy(false); setSelected(null); changed(); }
  }
  return <section className="grid gap-3">
    <h2>{t(mode === "results" ? "historyTitle" : mode === "details" ? "catalogue.allRounds" : "dashboard.browse")}</h2>
    <p className="oc-hint m-0">{t(mode === "results" ? "catalogue.chooseResults" : mode === "details" ? "catalogue.chooseDetails" : "dashboard.roundListNote")}</p>
    <ul className="m-0 grid gap-4 list-none p-0">{history.map(item => <li key={item.id}>
      <Card flat accent="blue" className="flex flex-wrap items-center justify-between gap-3">
        {item.deletionPending ? <p className="m-0">{item.title} — {t("deletionPending")}</p> : <Link className="min-w-0 break-words py-3" href={mode === "results" ? { pathname: "/results", query: { round: item.id } } : { pathname: "/voting", query: { panel: "details", round: item.id } }}>{item.title}</Link>}
        {item.status && !item.deletionPending && <Badge>{t(`states.${item.status}`)}</Badge>}
        {mode === "records" && item.status === "published" && !item.deletionPending && <Link className="min-w-0 break-words py-3" href={{ pathname: "/results", query: { round: item.id } }}>{t("viewPublishedResults")}</Link>}
        {organiser && mode === "records" && (item.status === "published" || item.deletionPending) && <Button variant="secondary" disabled={busy} onClick={() => { setSelected(item); setNotice(null); }}>{t(item.deletionPending ? "retryDeleteRound" : "deleteRound")}</Button>}
        {organiser && mode === "records" && item.id === emptyDraftId && <Button variant="secondary" disabled={busy} onClick={() => { setSelected({ ...item, empty: true }); setNotice(null); }}>{t("emptyRound.delete")}</Button>}
      </Card>
    </li>)}</ul>
    {notice && <p role={notice === "roundDeleted" ? "status" : "alert"}>{t(notice)}</p>}
    {organiser && mode === "records" && <ConfirmationDialog open={selected !== null} title={t(selected?.empty ? "confirmActions.delete-empty.title" : "deleteRoundTitle")} description={t(selected?.empty ? "confirmActions.delete-empty.text" : "deleteRoundDescription", { title: selected?.title ?? "" })} confirmLabel={t(busy ? "working" : "confirmDeleteRound")} cancelLabel={t("cancel")} busy={busy} confirm={() => void remove()} cancel={() => { if (!busy) setSelected(null); }} />}
  </section>;
}
