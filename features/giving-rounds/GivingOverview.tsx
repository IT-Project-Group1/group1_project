import { getFormatter, getTranslations } from "next-intl/server";
import { Badge, Card } from "@/components/brand";
import type { GivingDemoSeed } from "./fixture-provider";
import type { GivingRound } from "@/lib/oc-api";

const RULES = ["proposing", "eligibility", "ballot", "privacy", "allocation", "participation"] as const;

export async function GivingOverview({ locale, rounds, source, failed, demo }: {
  locale: string;
  demo: GivingDemoSeed;
  rounds: GivingRound[];
  source: "fixture" | "api";
  failed: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "Giving" });
  const format = await getFormatter({ locale });
  return (
    <div className="grid gap-8 pt-6">
      <section className="grid gap-3">
        <p className="oc-eyebrow m-0">{t("eyebrow")}</p>
        <h1>{t("title")}</h1>
        <p className="oc-lead m-0">{t("lead")}</p>
        <div className="flex flex-wrap gap-3"><Badge tone="info">{t("simulated")}</Badge><Badge tone="warning">{t("draft")}</Badge></div>
        <p className="oc-muted m-0">{t("progress")}</p>
      </section>
      <section className="grid gap-4" aria-labelledby="demo-heading">
        <h2 id="demo-heading">{t("demoTitle")}</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          <Card accent="mint"><h3>{t("budget")}</h3><p className="oc-lead">{format.number(demo.round.budgetEur, { style: "currency", currency: "EUR" })}</p><p>{t("funding")}</p></Card>
          <Card accent="blue"><h3>{t("voters")}</h3><p className="oc-lead">{format.number(demo.voters.length)}</p><p>{t("voterRange", { first: demo.voters[0].id, last: demo.voters[demo.voters.length - 1].id })}</p></Card>
          <Card accent="yellow"><h3>{t("proposals")}</h3><p className="oc-lead">{format.number(demo.proposals.length)}</p><p>{t("seedNote")}</p></Card>
        </div>
      </section>
      <section className="grid gap-4" aria-labelledby="rules-heading">
        <h2 id="rules-heading">{t("rulesTitle")}</h2>
        <p className="m-0">{t("review")}</p>
        <Card accent="lavender"><dl className="m-0 grid gap-5">{RULES.map(key => <div key={key}><dt className="font-semibold">{t(`rules.${key}.title`)}</dt><dd className="m-0">{t(`rules.${key}.text`)}</dd></div>)}</dl></Card>
      </section>
      <section className="grid gap-4" aria-labelledby="proposals-heading">
        <h2 id="proposals-heading">{t("proposalsTitle")}</h2>
        <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2">{demo.proposals.map(proposal => <li key={proposal.id}><Card accent="mint" className="grid gap-3"><Badge tone="info">{t("generated")}</Badge><h3>{t(`projects.${proposal.copyKey}.title`)}</h3><p className="m-0">{t(`projects.${proposal.copyKey}.text`)}</p><p className="oc-muted m-0">{proposal.id}</p></Card></li>)}</ul>
      </section>
      <section className="grid gap-4" aria-labelledby="rounds-heading">
        <h2 id="rounds-heading">{t("roundsTitle")}</h2>
        <p className="m-0">{t("source", { source: t(`sources.${source}`) })}</p>
        {failed ? <Card accent="yellow" role="alert">{t("loadError")}</Card> : rounds.length === 0 ? <p>{t("empty")}</p> : <ul className="m-0 grid list-none gap-4 p-0">{rounds.map(round => <li key={round.id}><Card accent="blue" className="grid gap-2"><h3>{source === "fixture" ? t("demoTitle") : round.title}</h3><div><Badge tone="info">{t(`statuses.${round.status}`)}</Badge></div><p className="m-0">{t("roundBudget", { amount: format.number(round.budgetEur, { style: "currency", currency: "EUR" }) })}</p><p className="oc-muted m-0">{t("catalogueNote")}</p></Card></li>)}</ul>}
      </section>
    </div>
  );
}
