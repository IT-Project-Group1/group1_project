"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Badge, Card } from "@/components/brand";
import type { VotingResults } from "./provider";
import { rankResults, type RankedResult } from "./result-ranking";
import styles from "./PublishedResults.module.css";
import { CountVerification } from "./CountVerification";

export function PublishedResults({ results, compact = false, review = false, publicVoting = false }: { results: VotingResults; compact?: boolean; review?: boolean; publicVoting?: boolean }) {
  const t = useTranslations("Voting"), format = useFormatter();
  const rows = rankResults(results);
  const leaders = rows.filter(row => row.rank !== null && row.rank <= 3);
  const others = rows.filter(row => row.rank === null || row.rank > 3);
  const money = (cents: number) => format.number(cents / 100, { style: "currency", currency: "EUR" });
  const place = (row: RankedResult) => {
    const label = row.rank === null ? t("ranking.noPoints") : row.rank <= 3 ? t(`ranking.places.${row.rank}`) : t("ranking.place", { rank: row.rank });
    return row.rank !== null && row.tied ? t("ranking.shared", { place: label }) : label;
  };
  return <section aria-labelledby="voting-results" className={styles.section}>
    <h2 id="voting-results" className="sr-only">{t(review ? "counting.review" : "ranking.title")}</h2>
    <dl className={styles.summary}>
      <div><dt>{t(publicVoting ? "public.ballots" : "ranking.ballots")}</dt><dd>{format.number(results.ballotCount)}</dd></div>
      <div><dt>{t("ranking.budget")}</dt><dd>{money(results.budgetCents)}</dd></div>
      <div><dt>{t("remainingBudget.title")}</dt><dd>{money(results.unallocatedCents)}</dd></div>
      <div><dt>{t("ranking.fundedProjects")}</dt><dd>{format.number(results.rows.filter(row => row.fundingCents > 0).length)}</dd></div>
    </dl>
    {leaders.length ? <>
      <p className="m-0">{t("ranking.fundingNote")}</p>
      <ol className={styles.leaders} aria-label={t("ranking.leadingProjects")}>
        {leaders.map(row => <li key={row.projectId}>
          <Card flat={compact} accent={row.rank === 1 ? "mint" : row.rank === 2 ? "blue" : "lavender"} className={styles.leader}>
            <div className={styles.place}>
              <Badge tone={row.rank === 1 ? "success" : "info"}>{place(row)}</Badge>
            </div>
            <h3 className={styles.project}>{row.title}</h3>
            <p className={styles.award}>{money(row.fundingCents)}</p>
            <p className="oc-muted m-0">{t("ranking.funding")}</p>
            <div className={styles.score}>
              <span>{t("points", { count: row.points })}</span>
              <span>{t("ranking.share", { share: format.number(row.share, { style: "percent", maximumFractionDigits: 1 }) })}</span>
            </div>
            <div className={styles.track} aria-hidden="true"><span style={{ width: `${row.share * 100}%` }} /></div>
          </Card>
        </li>)}
      </ol>
    </> : <Card flat={compact} accent="blue" className="grid gap-3"><h3>{t("ranking.noScoresTitle")}</h3><p className="m-0">{t("ranking.noScoresText")}</p></Card>}
    {!!others.length && <section className="grid gap-4" aria-labelledby="other-project-results">
      <h3 id="other-project-results">{t(leaders.length ? "ranking.otherProjects" : "ranking.allProjects")}</h3>
      <ol className={styles.remaining}>{others.map(row => <li key={row.projectId}>
        <Card flat className={styles.row}>
          <div className="grid gap-2"><div><Badge>{place(row)}</Badge></div><h4 className={styles.name}>{row.title}</h4></div>
          <dl className={styles.rowStats}><div><dt>{t("ranking.points")}</dt><dd>{format.number(row.points)}</dd></div><div><dt>{t("ranking.funding")}</dt><dd>{money(row.fundingCents)}</dd></div></dl>
        </Card>
      </li>)}</ol>
    </section>}
    <CountVerification results={results} review={review} />
    <p className="oc-hint m-0">{t("simulatedFunding")}</p>
  </section>;
}
