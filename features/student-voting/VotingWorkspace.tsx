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

export function VotingWorkspace({ roundId, view = "vote" }: { roundId?: string; view?: "vote" | "results" }) {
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
  const metadata = round && <div className="grid gap-3">
    <p className="m-0">{t("methodLabel", { method: t(`methods.${round.method}`) })}</p>
    {!round.manualVoting && <p className="m-0">{t("window", { start: format.dateTime(round.opensAt, { dateStyle: "medium", timeStyle: "short", timeZone: zone }), end: format.dateTime(round.closesAt, { dateStyle: "medium", timeStyle: "short", timeZone: zone }), zone })}</p>}
    <p className="m-0">{t("budget", { amount: format.number(round.budgetCents / 100, { style: "currency", currency: "EUR" }) })}</p>
    {round.proposalBrief && <p className="m-0 whitespace-pre-wrap break-words">{round.proposalBrief}</p>}
    {round.manualVoting && <p className="m-0">{t("manualVotingNote")}</p>}
    <p className="oc-muted m-0">{t("fundingRule")}</p>
  </div>;
  return <div className="grid gap-6 py-6">
    <h1>{t(resultsView ? organiser ? "resultActions.title" : "resultsTitle" : organising ? "workspaceTitle" : "title")}</h1>
    {!(organiser && resultsView) && <p className="oc-lead m-0">{t(resultsView ? "resultsLead" : organising ? "clarity.workspaceLead" : "lead")}</p>}
    {!organiser && <nav aria-label={t("sectionsLabel")} className="flex flex-wrap gap-3">
      <Link href="/voting" className={buttonClassName} data-variant={resultsView ? "secondary" : "primary"} aria-current={!resultsView ? "page" : undefined}>{t("voteTab")}</Link>
      <Link href="/results" className={buttonClassName} data-variant={resultsView ? "primary" : "secondary"} aria-current={resultsView ? "page" : undefined}>{t("resultsTitle")}</Link>
    </nav>}
    {organiser && resultsView && <div><Link href="/voting" className={buttonClassName} data-variant="secondary">{t("resultActions.backToWorkspace")}</Link></div>}
    {loading ? <p role="status">{t("loading")}</p> : failed ? <Card accent="yellow" className="grid gap-4"><p role="alert">{t("errors.voting-unavailable")}</p><div><Button onClick={state.refresh}>{t("refresh")}</Button></div></Card> : <>
      {organiser && !!overview?.history.length && <RoundHistory history={overview.history} currentRoundId={overview.currentRoundId} organiser provider={provider} changed={state.refresh} selectedRoundId={roundId} />}
      {organiser && currentDeleting && <p role="status">{t("resultActions.cleanupPending")}</p>}
      {!round ? (!managingRound && !currentDeleting && <Card accent="blue">{t("noRound")}</Card>) : !(organiser && resultsView) && <Card accent="blue" className="grid gap-4">
        <h2>{round.title}</h2>{!managingRound && <div><Badge tone={status === "open" ? "success" : status === "published" ? "info" : "neutral"}>{t(`states.${status}`)}</Badge></div>}
        {organiser ? <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("resultActions.roundDetails")}</summary><div className="pt-3">{metadata}</div></details> : <>{metadata}<div><Button variant="secondary" onClick={state.refresh}>{t("refresh")}</Button></div></>}
      </Card>}
      {organising && !currentDeleting && <RoundManager key={round?.id ?? "new"} round={round} provider={provider} changed={state.refresh} archived={roundId !== undefined} />}
      {!resultsView && round && account.session?.role === "participant" && (overview?.ballot ? <Card accent="mint" className="grid gap-4">
        <h2>{t("ballotSaved")}</h2><p className="m-0">{t("alreadyVotedNote")}</p>
        <ol className="m-0 list-decimal pl-5">{overview.ballot.choices.map(id => <li key={id} className="break-words">{round.projects.find(project => project.id === id)?.title}</li>)}</ol>
      </Card> : status === "open" ? <BallotForm key={`${account.session.id}:${round.id}`} round={round} provider={provider} enabled saved={state.refresh} /> : <p role="status">{t("notOpen")}</p>)}
      {!resultsView && !account.session && <Card accent="blue" className="grid gap-4"><p className="m-0">{t("studentSignIn")}</p><div><Link href={{ pathname: "/sign-in", query: { role: "student" } }} className={buttonClassName}>{t("signIn")}</Link></div></Card>}
      {resultsView && !publishedResults && !currentDeleting && <Card accent="yellow"><p role="status" className="m-0">{t("resultsWaiting")}</p></Card>}
      {!resultsView && !managingRound && publishedResults && <Card accent="mint"><Link href={{ pathname: "/results", query: { round: round!.id } }}>{t("viewPublishedResults")}</Link></Card>}
      {resultsView && publishedResults && (organiser ? <Card accent="blue"><details key={round!.id}>
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("resultActions.viewResults", { title: round!.title })}</summary>
        <div className="grid gap-4 pt-4"><PublishedResults results={publishedResults} compact /><details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("resultActions.roundDetails")}</summary><div className="pt-3">{metadata}</div></details></div>
      </details></Card> : <PublishedResults results={publishedResults} />)}
      {!organiser && resultsView && !!overview?.history.length && <RoundHistory history={overview.history} currentRoundId={overview.currentRoundId} organiser={false} provider={provider} changed={state.refresh} selectedRoundId={roundId} />}
    </>}
  </div>;
}
