"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useAccount } from "@/features/authentication";
import { Badge, Button, Card, buttonClassName } from "@/components/brand";
import { Link } from "@/i18n/routing";
import { BallotForm } from "./BallotForm";
import { RoundManager } from "./RoundManager";
import { useVoting } from "./useVoting";
import { votingState } from "./logic";
import { RoundHistory } from "./RoundHistory";
import { PublishedResults } from "./PublishedResults";
import type { OrganiserPanel } from "./organiser-panels";

export function VotingWorkspace({ roundId, view = "vote", panel = "overview" }: { roundId?: string; view?: "vote" | "results"; panel?: OrganiserPanel }) {
  const t = useTranslations("Voting"), format = useFormatter();
  const account = useAccount();
  const state = useVoting(account.session?.id, account.loading, roundId);
  const { overview, loading, failed, now, provider } = state;
  const round = overview?.round ?? null, status = votingState(round, now);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const resultsView = view === "results", organiser = account.session?.role === "organiser";
  const organising = organiser && !resultsView, managingRound = organising && roundId === undefined;
  const publishedResults = round?.status === "published" ? overview?.results : null;
  const currentDeleting = overview?.history.some(item => item.id === overview.currentRoundId && item.deletionPending);
  const metadata = round && <div className="grid gap-4">
    <p className="m-0">{t("flow.sourceLabel", { source: t(`flow.sources.${round.proposalSource ?? "students"}.title`) })}</p>
    <p className="m-0">{t("methodLabel", { method: t(`methods.${round.method}`) })}</p>
    {!round.manualVoting && <p className="m-0">{t("window", { start: format.dateTime(round.opensAt, { dateStyle: "medium", timeStyle: "short", timeZone: zone }), end: format.dateTime(round.closesAt, { dateStyle: "medium", timeStyle: "short", timeZone: zone }), zone })}</p>}
    <p className="m-0">{t("budget", { amount: format.number(round.budgetCents / 100, { style: "currency", currency: "EUR" }) })}</p>
    {round.proposalBrief && <div><h3>{t("clarity.briefTitle")}</h3><p className="m-0 whitespace-pre-wrap break-words">{round.proposalBrief}</p></div>}
    <p className="m-0">{t("fundingRule")}</p>
  </div>;
  if (!account.loading && !organiser && panel !== "overview" && !resultsView) return <div className="grid gap-6 py-6">
    <h1 className="min-w-0 [overflow-wrap:anywhere]">{t(`screens.titles.${panel}`)}</h1><Card accent="blue"><p>{t("errors.organiser-required")}</p><Link href="/voting">{t("screens.back")}</Link></Card>
  </div>;
  return <div className="grid gap-6 py-6">
    <h1 className="min-w-0 [overflow-wrap:anywhere]">{t(resultsView ? "resultsTitle" : organising ? panel === "overview" ? "workspaceTitle" : `screens.titles.${panel}` : "title")}</h1>
    {!resultsView && (!organising || panel === "overview") && <p className="oc-lead m-0">{t(organising ? "clarity.workspaceLead" : "lead")}</p>}
    {organiser && (resultsView || panel !== "overview") && <div><Link href="/voting" className={buttonClassName} data-variant="secondary">{t("screens.back")}</Link></div>}
    {!organiser && <nav aria-label={t("sectionsLabel")} className="flex flex-wrap gap-3">
      <Link href="/voting" className={buttonClassName} data-variant={resultsView ? "secondary" : "primary"} aria-current={!resultsView ? "page" : undefined}>{t("voteTab")}</Link>
      <Link href="/results" className={buttonClassName} data-variant={resultsView ? "primary" : "secondary"} aria-current={resultsView ? "page" : undefined}>{t("resultsTitle")}</Link>
    </nav>}
    {loading ? <p role="status">{t("loading")}</p> : failed ? <Card accent="yellow" className="grid gap-4"><p role="alert">{t("errors.voting-unavailable")}</p><div><Button onClick={state.refresh}>{t("refresh")}</Button></div></Card> : <>
      {organiser && currentDeleting && <p role="status">{t("resultActions.cleanupPending")}</p>}
      {!round ? (!managingRound && !currentDeleting && <Card accent="blue">{t("noRound")}</Card>) : <Card accent="blue" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="break-words">{round.title}</h2><Badge tone={status === "open" ? "success" : status === "published" ? "info" : "neutral"}>{t(`states.${status}`)}</Badge></div>
        {organiser && (resultsView || panel === "overview") && <nav aria-label={t("screens.roundTools")} className="flex flex-wrap gap-3">
          <Link href={{ pathname: "/voting", query: { panel: "details", ...(roundId ? { round: round.id } : {}) } }} className={buttonClassName} data-variant="secondary">{t("resultActions.roundDetails")}</Link>
          {!resultsView && round.status === "draft" && <>
            <Link href={{ pathname: "/voting", query: { panel: "settings" } }} className={buttonClassName} data-variant="secondary">{t("screens.settingsLink")}</Link>
            <Link href={{ pathname: "/voting", query: { panel: "testing" } }} className={buttonClassName} data-variant="secondary">{t("screens.testingLink")}</Link>
          </>}
        </nav>}
        {organising && panel === "details" && <>{metadata}<Link href="/rules">{t("clarity.groundRules")}</Link></>}
        {!organiser && !resultsView && <>{metadata}<div><Button variant="secondary" onClick={state.refresh}>{t("refresh")}</Button></div></>}
      </Card>}
      {organising && panel !== "details" && !currentDeleting && <RoundManager key={`${round?.id ?? "new"}:${panel}`} round={round} provider={provider} changed={state.refresh} archived={roundId !== undefined} panel={panel} countedResults={overview?.countedResults} />}
      {!resultsView && round && account.session?.role === "participant" && (overview?.ballot ? <Card accent="mint" className="grid gap-4">
        <h2>{t("ballotSaved")}</h2><p className="m-0">{t("alreadyVotedNote")}</p>
        <ol className="m-0 list-decimal pl-5">{overview.ballot.choices.map(id => <li key={id} className="break-words">{round.projects.find(project => project.id === id)?.title}</li>)}</ol>
      </Card> : status === "open" ? <BallotForm key={`${account.session.id}:${round.id}`} round={round} provider={provider} enabled saved={state.refresh} /> : <p role="status">{t("notOpen")}</p>)}
      {!resultsView && !account.session && <Card accent="blue" className="grid gap-4"><p className="m-0">{t("studentSignIn")}</p><div><Link href={{ pathname: "/sign-in", query: { role: "student" } }} className={buttonClassName}>{t("signIn")}</Link></div></Card>}
      {resultsView && !publishedResults && !currentDeleting && <Card accent="yellow"><p role="status" className="m-0">{t("resultsWaiting")}</p></Card>}
      {!resultsView && !managingRound && publishedResults && <Card accent="mint"><Link href={{ pathname: "/results", query: { round: round!.id } }}>{t("viewPublishedResults")}</Link></Card>}
      {resultsView && publishedResults && <PublishedResults results={publishedResults} />}
      {resultsView && !!overview?.history.length && <RoundHistory history={overview.history} currentRoundId={overview.currentRoundId} organiser={organiser} provider={provider} changed={state.refresh} selectedRoundId={roundId} />}
    </>}
  </div>;
}
