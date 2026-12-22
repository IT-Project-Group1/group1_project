"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge, Button, Card } from "@/components/brand";
import { createVotingProvider } from "./client";
import { onlineTesting } from "@/lib/config/environment";
import { BallotForm } from "./BallotForm";
import { PublishedResults } from "./PublishedResults";
import { votingState } from "./logic";
import type { PublicVotingOverview } from "./provider";

/** Public access never creates or replaces the application's signed-in account. */
export function PublicVotingWorkspace({ roundId }: { roundId: string }) {
  const t = useTranslations("Voting");
  const [provider] = useState(createVotingProvider);
  const [overview, setOverview] = useState<PublicVotingOverview | null>(null);
  const [failed, setFailed] = useState<string | null>(null), [version, setVersion] = useState(0);
  const [now, setNow] = useState(0);
  const refresh = () => setVersion(value => value + 1);
  useEffect(() => {
    let active = true, pending = false;
    async function load() {
      if (pending) return;
      pending = true;
      try {
        const data = await provider.loadPublic(roundId);
        if (active) { setOverview(data); setFailed(null); setNow(Date.now()); }
      } catch (error) {
        if (active) setFailed(typeof error === "object" && error !== null && "code" in error ? String(error.code) : "voting-unavailable");
      } finally { pending = false; }
    }
    void load(); const timer = setInterval(() => { if (!onlineTesting() || !document.hidden) void load(); }, onlineTesting() ? 60000 : 10000);
    return () => { active = false; clearInterval(timer); };
  }, [provider, roundId, version]);
  const status = overview ? votingState(overview.round, now) : null;
  if (failed) return <Card accent="yellow" className="grid gap-4"><h1>{t("public.title")}</h1><p role="alert">{t.has(`errors.${failed}`) ? t(`errors.${failed}`) : t("errors.voting-unavailable")}</p><div><Button onClick={refresh}>{t("refresh")}</Button></div></Card>;
  if (!overview) return <p role="status">{t("loading")}</p>;
  const { round, ballot, results } = overview;
  return <section className="grid min-w-0 gap-6 py-6" aria-labelledby="public-round-heading">
    <Card accent="blue" className="grid min-w-0 gap-4">
      <h1 id="public-round-heading" className="min-w-0 [overflow-wrap:anywhere]">{round.title}</h1>
      <div><Badge tone={status === "open" ? "success" : "neutral"}>{t(`states.${status}`)}</Badge></div>
      {round.proposalBrief && <p className="m-0 whitespace-pre-wrap break-words">{round.proposalBrief}</p>}
      <p className="m-0">{t("public.noSignIn")}</p>
      <p className="oc-hint m-0">{t("public.browserLimit")}</p>
    </Card>
    {ballot && <Card accent="mint" className="grid gap-3"><h2>{t("ballotSaved")}</h2><p className="m-0">{t("public.saved")}</p><ol className="m-0 list-decimal pl-5">{ballot.choices.map(id => <li key={id} className="break-words">{round.projects.find(project => project.id === id)?.title}</li>)}</ol></Card>}
    {!ballot && status === "open" && <BallotForm key={round.id} round={round} provider={{ cast: (id, choices) => provider.castPublic(id, choices) }} publicVoting enabled saved={refresh} />}
    {!ballot && status !== "open" && status !== "published" && <p role="status">{t("notOpen")}</p>}
    {status === "closed" && <p role="status">{t("resultsWaiting")}</p>}
    {results && <PublishedResults results={results} publicVoting />}
  </section>;
}
