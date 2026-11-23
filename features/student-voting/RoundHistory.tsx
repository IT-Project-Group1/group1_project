"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Card } from "@/components/brand";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Link, useRouter } from "@/i18n/routing";
import type { VotingOverview, VotingProvider } from "./provider";

export function RoundHistory({ history, currentRoundId, organiser, provider, changed, selectedRoundId }: {
  history: VotingOverview["history"]; currentRoundId?: string; organiser: boolean; provider: VotingProvider;
  changed: () => void; selectedRoundId?: string;
}) {
  const t = useTranslations("Voting"), router = useRouter();
  const [selected, setSelected] = useState<{ id: string; title: string } | null>(null);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState<string | null>(null);
  const lock = useRef(false);
  async function remove() {
    if (!selected || !organiser || lock.current) return;
    lock.current = true; setBusy(true); setNotice(null);
    try {
      await provider.manage("delete", selected.id);
      setNotice("roundDeleted");
      if (selectedRoundId === selected.id || currentRoundId === selected.id) router.replace("/voting");
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "round-delete-incomplete";
      setNotice(t.has(`errors.${code}`) ? `errors.${code}` : "errors.round-delete-incomplete");
    } finally { lock.current = false; setBusy(false); setSelected(null); changed(); }
  }
  return <section className="grid gap-3">
    <h2>{t("historyTitle")}</h2>{!organiser && <Link href="/results">{t("currentRound")}</Link>}
    <ul className="m-0 grid gap-4 list-none p-0">{history.map(item => <li key={item.id}>
      <Card flat accent="blue" className="flex flex-wrap items-center justify-between gap-3">
        {item.deletionPending ? <p className="m-0">{item.title} — {t("deletionPending")}</p> : <Link href={{ pathname: "/results", query: { round: item.id } }}>{item.title}</Link>}
        {organiser && <Button variant="secondary" disabled={busy} onClick={() => { setSelected(item); setNotice(null); }}>{t(item.deletionPending ? "retryDeleteRound" : "deleteRound")}</Button>}
      </Card>
    </li>)}</ul>
    {notice && <p role={notice === "roundDeleted" ? "status" : "alert"}>{t(notice)}</p>}
    <ConfirmationDialog open={selected !== null} title={t("deleteRoundTitle")} description={t("deleteRoundDescription", { title: selected?.title ?? "" })} confirmLabel={t(busy ? "working" : "confirmDeleteRound")} cancelLabel={t("cancel")} busy={busy} confirm={() => void remove()} cancel={() => { if (!busy) setSelected(null); }} />
  </section>;
}
