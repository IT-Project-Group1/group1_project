"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge, Button, Card, buttonClassName } from "@/components/brand";
import { useAccount } from "@/features/authentication";
import { getProposalProvider } from "@/features/project-proposals";
import { createVotingProvider } from "@/features/student-voting";
import { Link } from "@/i18n/routing";
import { groupProjectOutcomes, loadProjectOutcomes, type ProjectOutcome } from "./provider";

export function ProposerReport() {
  const t = useTranslations("ProjectReport"), format = useFormatter(), account = useAccount();
  const [proposals] = useState(getProposalProvider), [voting] = useState(createVotingProvider);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ key: string; rows: ProjectOutcome[]; failed: boolean }>({ key: "", rows: [], failed: false });
  const id = account.session?.id, key = `${id ?? "guest"}:${version}`;
  useEffect(() => {
    if (account.loading || !id) return;
    let active = true;
    void loadProjectOutcomes(proposals, voting).then(rows => { if (active) setState({ key, rows, failed: false }); }, () => { if (active) setState({ key, rows: [], failed: true }); });
    return () => { active = false; };
  }, [account.loading, id, key, proposals, voting]);
  const loading = account.loading || (!!id && state.key !== key);
  const money = (value: number) => format.number(value / 100, { style: "currency", currency: "EUR" });
  const groups = groupProjectOutcomes(state.rows);
  return <section className="grid min-w-0 gap-6 py-6" aria-labelledby="project-report-title">
    <h1 id="project-report-title">{t("title")}</h1>
    <p className="oc-lead m-0">{t("lead")}</p>
    <nav aria-label={t("navigation")} className="flex flex-wrap gap-3"><Link href="/giving" className={buttonClassName} data-variant="secondary">{t("browse")}</Link>{id && <Button variant="secondary" disabled={loading} onClick={() => setVersion(value => value + 1)}>{t("refresh")}</Button>}</nav>
    {loading ? <p role="status">{t("loading")}</p> : !id ? <Card accent="blue" className="grid gap-3"><p className="m-0">{t("signInNote")}</p><div><Link href="/sign-in" className={buttonClassName}>{t("signIn")}</Link></div></Card> : state.failed ? <Card accent="yellow"><p role="alert">{t("error")}</p></Card> : state.rows.length === 0 ? <Card accent="blue"><p className="m-0">{t("empty")}</p></Card> : <div className="grid min-w-0 gap-8">{groups.map(group => <section key={group.id} className="grid min-w-0 gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-3"><h2 className="min-w-0 break-words">{group.title ?? t(group.id ? "states.unavailable" : "states.unscoped")}</h2><Badge>{t("proposalCount", { count: group.rows.length })}</Badge></div>
      <ul className="m-0 grid min-w-0 list-none gap-5 p-0">{group.rows.map(row => <li key={row.proposal.id}><Card flat accent="blue" className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3"><h3 className="min-w-0 break-words">{row.proposal.title}</h3><Badge tone={row.state === "published" && (row.fundingCents ?? 0) > 0 ? "success" : "neutral"}>{t(`states.${row.state}`)}</Badge></div>
      {row.state === "published" && <p className="oc-hint m-0">{row.rank == null ? t("noPosition") : t(row.tied ? "sharedPosition" : "position", { rank: row.rank })}</p>}
      <dl className="m-0 grid gap-3 sm:grid-cols-3"><div><dt className="oc-muted">{t("requested")}</dt><dd className="m-0 font-semibold">{money(row.proposal.requestedCents)}</dd></div>{row.state === "published" && <><div><dt className="oc-muted">{t("points")}</dt><dd className="m-0 font-semibold">{format.number(row.points ?? 0)}</dd></div><div><dt className="oc-muted">{t("allocated")}</dt><dd className="m-0 font-semibold">{money(row.fundingCents ?? 0)}</dd></div></>}</dl>
      {row.state === "published" && <p className="m-0">{t((row.fundingCents ?? 0) >= row.proposal.requestedCents ? "full" : (row.fundingCents ?? 0) > 0 ? "partial" : "none")}</p>}
      {row.state === "published" && row.proposal.votingRoundId && <div><Link href={{ pathname: "/results", query: { round: row.proposal.votingRoundId } }} className={buttonClassName} data-variant="secondary">{t("results")}</Link></div>}
    </Card></li>)}</ul>
    </section>)}</div>}
  </section>;
}
