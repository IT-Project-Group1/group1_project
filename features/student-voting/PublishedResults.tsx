"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Card } from "@/components/brand";
import type { VotingResults } from "./provider";

export function PublishedResults({ results, compact = false }: { results: VotingResults; compact?: boolean }) {
  const t = useTranslations("Voting"), format = useFormatter();
  return <section aria-labelledby="voting-results" className="grid gap-4">
    <h2 id="voting-results" className={compact ? "sr-only" : undefined}>{t("resultsTitle")}</h2>
    <p className="m-0">{t("resultSummary", { ballots: results.ballotCount, points: results.totalPoints })}</p>
    {(!compact || results.unallocatedCents > 0) && <p className="m-0">{t("unallocated", { amount: format.number(results.unallocatedCents / 100, { style: "currency", currency: "EUR" }) })}</p>}
    <div className="grid gap-4 sm:grid-cols-2">{results.rows.map((row, index) => <Card key={row.projectId} data-motion={compact ? "none" : "lift"} data-reveal={compact ? undefined : "true"} data-reveal-index={index % 3} flat={compact} accent="mint" className="grid gap-3">
      <h3 className="break-words">{row.title}</h3><p className="m-0">{t("points", { count: row.points })}</p>
      <p className="m-0">{t("allocation", { amount: format.number(row.fundingCents / 100, { style: "currency", currency: "EUR" }) })}</p>
    </Card>)}</div>
  </section>;
}
