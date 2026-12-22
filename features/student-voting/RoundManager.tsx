"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Badge, Button, Card, Input, buttonClassName } from "@/components/brand";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Link, useRouter } from "@/i18n/routing";
import { useAccount } from "@/features/authentication";
import { RoundTimeline, submissionState, useRoundSchedule } from "@/features/round-schedule";
import { getProposalProvider, type Proposal } from "@/features/project-proposals";
import { validConfiguration } from "./logic";
import type { RoundAction, RoundConfiguration, VotingAudience, VotingMethod, VotingProvider, VotingResults, VotingRound } from "./provider";
import type { OrganiserPanel } from "./organiser-panels";
import { PublishedResults } from "./PublishedResults";
import { PublicVotingShare } from "./PublicVotingShare";
import { RoundMenu } from "./RoundMenu";
import { canShareVoting } from "./round-navigation";
import { onlineTesting } from "@/lib/config/environment";

export function RoundManager({ round, provider, changed, archived, panel = "overview", countedResults }: { round: VotingRound | null; provider: VotingProvider; changed: () => void; archived: boolean; panel?: OrganiserPanel; countedResults?: VotingResults | null }) {
  const t = useTranslations("Voting");
  const account = useAccount();
  const router = useRouter();
  const schedule = useRoundSchedule(account.session?.id, account.loading);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState<string | null>(null);
  const [audience, setAudience] = useState<VotingAudience>(round?.status === "draft" ? round.audience ?? "university" : "university");
  const [proposalSource, setProposalSource] = useState(round?.status === "draft" ? round.proposalSource ?? "students" : "students");
  const [confirmation, setConfirmation] = useState<"open" | "close" | "publish" | null>(null);
  const [proposalProvider] = useState(getProposalProvider);
  const [proposalState, setProposalState] = useState<{ rows: Proposal[]; ready: boolean; failed: boolean }>({ rows: [], ready: false, failed: false });
  useEffect(() => {
    if (round?.status !== "draft") return;
    return proposalProvider.watch(rows => setProposalState({ rows, ready: true, failed: false }),
      () => setProposalState(previous => ({ ...previous, failed: true })));
  }, [proposalProvider, round?.id, round?.status]);
  const lock = useRef(false);
  async function perform(action: RoundAction, configuration?: RoundConfiguration) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice(null);
    try {
      const id = await provider.manage(action, round?.id, configuration);
      setConfirmation(null); setNotice(action === "delete-empty" ? "roundDeleted" : "actionSaved"); changed();
      if (action === "publish") router.push({ pathname: "/results", query: { round: id } });
      else if (action === "close") router.push({ pathname: "/voting", query: { panel: "count" } });
      else if (action === "create") router.push({ pathname: "/voting", query: { panel: "proposals" } });
      else if (action === "configure" || action === "open" || action === "delete-empty") router.push("/voting");
    }
    catch (caught) {
      const code = typeof caught === "object" && caught !== null && "code" in caught ? String(caught.code) : "voting-unavailable";
      setNotice(code); setConfirmation(null);
    } finally { lock.current = false; setBusy(false); }
  }
  async function configure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget), title = data.get("title"), method = data.get("method"), brief = data.get("proposalBrief");
    const source = data.get("proposalSource") ?? (round?.status === "draft" ? round.proposalSource ?? "students" : "students");
    const configuration = { title: typeof title === "string" ? title : "", method: method as VotingMethod, proposalBrief: typeof brief === "string" ? brief : "", audience, proposalSource: audience === "public" || source === "organisers" ? "organisers" as const : "students" as const };
    if (!validConfiguration(configuration)) { setNotice("invalid-configuration"); return; }
    await perform(!round || round.status === "published" ? "create" : "configure", configuration);
  }
  async function setPreparation(enabled: boolean) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice(null);
    try { await schedule.provider.setEnabled(enabled); setNotice("actionSaved"); }
    catch { setNotice("voting-unavailable"); }
    finally { lock.current = false; setBusy(false); }
  }
  if (archived) return null;
  const collecting = submissionState(schedule.schedule, schedule.now) === "open";
  const organiserProvided = round?.proposalSource === "organisers";
  const proposalsReady = proposalState.ready && !proposalState.failed;
  const proposals = round ? proposalState.rows.filter(row => row.votingRoundId === round.id
    || (row.votingRoundId === undefined && (round.includeLegacyProposals ?? true))) : [];
  const publishedCount = proposals.filter(row => row.status === "published").length;
  const configurationForm = <form key={`${round?.id ?? "new"}:${round?.method}:${round?.title}:${round?.proposalBrief}`} onSubmit={event => void configure(event)} noValidate className="grid gap-5" aria-busy={busy}>
    <fieldset disabled={busy || round?.status === "draft"} className="m-0 grid gap-2 border-0 p-0"><legend className="mb-2 font-semibold">{t("public.chooseAudience")}</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">{(["university", "public"] as const).map(value => <label key={value} className="flex min-h-11 items-center gap-2">
        <input type="radio" name="audience" value={value} checked={audience === value} onChange={() => setAudience(value)} className="h-5 w-5 shrink-0" /><span>{t(`public.audiences.${value}`)}</span>
      </label>)}</div>
    </fieldset>
    {audience === "public" && <p className="oc-hint m-0">{t("public.organiserOnly")}</p>}
    <Input id="voting-round-title" name="title" label={t("roundTitle")} hint={t("clarity.titleHint")} required maxLength={120} defaultValue={round?.status === "draft" ? round.title : ""} disabled={busy} />
    <Input id="round-proposal-brief" name="proposalBrief" label={t(audience === "public" ? "public.description" : "flow.briefLabel")} hint={t("flow.briefHint")} maxLength={2000} defaultValue={round?.status === "draft" ? round.proposalBrief : ""} disabled={busy} />
    <fieldset disabled={busy || round?.status === "draft" || audience === "public"} className="m-0 border-0 p-0"><legend className="sr-only">{t("flow.chooseSource")}</legend>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <span className="font-semibold" aria-hidden="true">{t("flow.chooseSource")}</span>
      {(["students", "organisers"] as const).map(source => <label key={source} htmlFor={`proposal-source-${source}`} aria-label={t(source === "students" ? "flow.yes" : "flow.no")} className="flex min-h-11 items-center gap-2">
        <input id={`proposal-source-${source}`} type="radio" name="proposalSource" value={source} checked={source === (audience === "public" ? "organisers" : proposalSource)} onChange={() => setProposalSource(source)} className="h-5 w-5 shrink-0" />
        <span>{t(source === "students" ? "flow.yes" : "flow.no")}</span>
      </label>)}
      </div>
    </fieldset>
    {round?.status === "draft" && <p className="oc-muted m-0">{t("flow.sourceFixed")}</p>}
    <fieldset disabled={busy} className="m-0 grid gap-3 border-0 p-0"><legend className="mb-3 font-semibold">{t("chooseMethod")}</legend>
      {(["single", "approval", "ranked"] as const).map(method => <label key={method} htmlFor={`voting-method-${method}`} aria-label={t(`methods.${method}`)} className="flex min-h-11 items-start gap-3">
        <input id={`voting-method-${method}`} type="radio" name="method" value={method} defaultChecked={method === (round?.status === "draft" ? round.method : "single")} className="mt-1 h-5 w-5 shrink-0" />
        <span><strong>{t(`methods.${method}`)}</strong><span className="block">{t(`methodDescriptions.${method}`)}</span></span>
      </label>)}
    </fieldset>
    <div><Button type="submit" disabled={busy}>{t(busy ? "working" : !round || round.status === "published" ? "createRound" : "saveConfiguration")}</Button></div>
  </form>;
  const feedback = notice && <p role={notice === "actionSaved" || notice === "roundDeleted" ? "status" : "alert"}>{notice === "actionSaved" || notice === "roundDeleted" ? t(notice) : t.has(`errors.${notice}`) ? t(`errors.${notice}`) : t("errors.voting-unavailable")}</p>;
  const dialog = <ConfirmationDialog open={confirmation !== null} title={t(`confirmActions.${confirmation ?? "open"}.title`)} description={t(`confirmActions.${confirmation ?? "open"}.text`, { title: round?.title ?? "" })} confirmLabel={t(busy ? "working" : "confirmAction")} cancelLabel={t("cancel")} busy={busy} confirm={() => { if (confirmation) void perform(confirmation); }} cancel={() => { if (!busy) setConfirmation(null); }} />;
  const showConfiguration = panel === "settings" || panel === "new";
  if (showConfiguration) {
    const allowed = panel === "settings" ? round?.status === "draft" : !round || round.status === "published";
    return <Card accent="blue" className="grid gap-5">{allowed ? <><h2>{t(panel === "settings" ? "screens.editConfiguration" : "manageTitle")}</h2>{configurationForm}</> : <p className="m-0">{t(panel === "settings" ? "errors.method-locked" : "errors.finish-current-round")}</p>}{feedback}</Card>;
  }
  if (panel === "overview") return <RoundMenu round={round} readyToOpen={round?.status === "draft" && !collecting && !schedule.loading && !schedule.failed && proposalsReady && publishedCount > 0} counted={!!countedResults} now={schedule.now} />;
  if (!round) return <Card accent="blue">{t("noRound")}</Card>;
  if (panel === "share") return canShareVoting(round, schedule.now) ? <PublicVotingShare round={round} /> : <Card accent="blue">{t("catalogue.sharingClosed")}</Card>;
  if (panel === "close") return <Card accent="mint" className="grid gap-4"><h2>{t("closeRound")}</h2><p className="m-0">{t(round.status === "open" ? "clarity.votingNext" : "errors.round-not-open")}</p><div><Button disabled={busy || round.status !== "open"} onClick={() => setConfirmation("close")}>{t("closeRound")}</Button></div>{feedback}{dialog}</Card>;
  if (panel === "proposals" && round.status !== "draft") return <Card accent="blue">{t("errors.method-locked")}</Card>;
  if (panel === "open" && round.status !== "draft") return <Card accent="blue">{t("screens.votingAlreadyStarted")}</Card>;
  if ((panel === "publish" || panel === "count") && round.status === "published") return <Card accent="mint" className="grid gap-4"><p className="m-0">{t("states.published")}</p><Link href={{ pathname: "/results", query: { round: round.id } }}>{t("viewPublishedResults")}</Link></Card>;
  if (panel === "testing" && !onlineTesting()) return <Card accent="yellow" className="grid gap-4">
    <h2>{t("clarity.temporaryTesting")}</h2><p className="m-0">{t("demoNote")}</p>
    {!collecting && <p className="m-0">{t(organiserProvided ? "flow.preparationClosedNote" : "errors.demo-submissions-closed")}</p>}
    <div><Button variant="secondary" disabled={busy || round.status !== "draft" || !collecting || schedule.loading || schedule.failed} onClick={() => void perform("demo-proposals")}>{t(busy ? "working" : "addDemoProposals")}</Button></div>{feedback}
  </Card>;
  if (panel === "open") return <Card accent="blue" className="grid gap-4">
    <h2>{t("screens.openTitle")}</h2><p className="m-0">{t("methodLabel", { method: t(`methods.${round.method}`) })}</p>
    <p className="m-0">{t("screens.openNote")}</p>
    {proposalsReady && publishedCount > 0 && <ul className="m-0 grid gap-2 pl-5 list-disc">{proposals.filter(row => row.status === "published").map(row => <li key={row.id} className="break-words">{row.title}</li>)}</ul>}
    {proposalsReady && publishedCount === 0 && <p className="m-0">{t("emptyRound.needsPublished")}</p>}
    {collecting && <p className="m-0">{t("errors.proposals-still-open")}</p>}
    {proposalState.failed && <p role="alert">{t("emptyRound.proposalsUnavailable")}</p>}
    <div><Button disabled={busy || round.status !== "draft" || collecting || schedule.loading || schedule.failed || !proposalsReady || publishedCount === 0} onClick={() => setConfirmation("open")}>{t("openRound")}</Button></div>{feedback}{dialog}
  </Card>;
  if (panel === "count") return round.status !== "closed" ? <Card accent="blue">{t("errors.close-before-counting")}</Card> : <div className="grid gap-6">
    <Card accent="blue" className="grid gap-4">
      <h2>{t("counting.title")}</h2><p className="m-0">{t(countedResults ? "counting.privateNote" : "counting.beforeCount")}</p>
      {!countedResults && <div><Button disabled={busy} onClick={() => void perform("count")}>{t(busy ? "working" : "counting.count")}</Button></div>}
      {feedback}
    </Card>
    {countedResults && <><PublishedResults results={countedResults} review publicVoting={round.audience === "public"} /><div><Link href={{ pathname: "/voting", query: { panel: "publish" } }} className={buttonClassName}>{t("counting.continueToPublish")}</Link></div></>}
  </div>;
  if (panel === "publish") return <Card accent="mint" className="grid gap-4">
    <h2>{t("screens.publishTitle")}</h2>
    <p className="m-0">{t(round.status !== "closed" ? "errors.close-before-publishing" : !countedResults ? "errors.count-before-publishing" : "screens.publishNote")}</p>
    <p className="m-0">{t("methodLabel", { method: t(`methods.${round.method}`) })}</p>
    {round.status === "closed" && !countedResults && <div><Link href={{ pathname: "/voting", query: { panel: "count" } }} className={buttonClassName}>{t("counting.review")}</Link></div>}
    <div><Button disabled={busy || round.status !== "closed" || !countedResults} onClick={() => setConfirmation("publish")}>{t("publishResults")}</Button></div>{feedback}{dialog}
  </Card>;
  return <div className="grid gap-6">
    {round.status === "draft" && (organiserProvided ? <Card accent="blue" className="grid gap-4">
      <h2>{t("flow.prepareTitle")}</h2><div><Badge tone={collecting ? "info" : "neutral"}>{t(collecting ? "flow.preparing" : "flow.prepared")}</Badge></div>
      <div className="flex flex-wrap gap-3">
        {collecting && <Link href={{ pathname: "/giving", query: { view: "submit" } }} className={buttonClassName}>{t("flow.addProject")}</Link>}
        <Link href={{ pathname: "/giving", query: { view: "manage" } }} className={buttonClassName} data-variant="secondary">{t("flow.reviewProjects")}</Link>
        <Button variant="secondary" disabled={busy || schedule.loading || schedule.failed || !schedule.schedule} onClick={() => void setPreparation(!collecting)}>{t(collecting ? "flow.finishPreparation" : "flow.reopenPreparation")}</Button>
        {!collecting && (proposalsReady && publishedCount > 0 ? <Link href={{ pathname: "/voting", query: { panel: "open" } }} className={buttonClassName}>{t("openRound")}</Link> : <Button disabled>{t("openRound")}</Button>)}
      </div>
      {!collecting && proposalsReady && publishedCount === 0 && <p className="m-0" role="status">{t("emptyRound.needsPublished")}</p>}
      {proposalState.failed && <p className="m-0" role="alert">{t("emptyRound.proposalsUnavailable")}</p>}
    </Card> : <RoundTimeline state={schedule} organiser compact>
      <div className="flex flex-wrap gap-3">
        <Link href={{ pathname: "/giving", query: { view: "manage" } }} className={buttonClassName} data-variant="secondary">{t("editTimeline")}</Link>
        {!collecting && (proposalsReady && publishedCount > 0
          ? <Link href={{ pathname: "/voting", query: { panel: "open" } }} className={buttonClassName}>{t("openRound")}</Link>
          : <Button disabled>{t("openRound")}</Button>)}
      </div>
      {!collecting && proposalsReady && publishedCount === 0 && <p className="m-0" role="status">{t("emptyRound.needsPublished")}</p>}
      {proposalState.failed && <p className="m-0" role="alert">{t("emptyRound.proposalsUnavailable")}</p>}
    </RoundTimeline>)}
    {feedback}{dialog}
  </div>;
}
