"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Card, Input, buttonClassName } from "@/components/brand";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { Link } from "@/i18n/routing";
import { useAccount } from "@/features/authentication";
import { RoundTimeline, submissionState, useRoundSchedule } from "@/features/round-schedule";
import { validConfiguration, votingState } from "./logic";
import type { RoundAction, RoundConfiguration, VotingMethod, VotingProvider, VotingRound } from "./provider";

export function RoundManager({ round, provider, changed, archived }: { round: VotingRound | null; provider: VotingProvider; changed: () => void; archived: boolean }) {
  const t = useTranslations("Voting");
  const account = useAccount();
  const schedule = useRoundSchedule(account.session?.id, account.loading);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<"open" | "close" | "publish" | null>(null);
  const lock = useRef(false);
  async function perform(action: RoundAction, configuration?: RoundConfiguration) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice(null);
    try { await provider.manage(action, round?.id, configuration); setConfirmation(null); setNotice("actionSaved"); changed(); }
    catch (caught) {
      const code = typeof caught === "object" && caught !== null && "code" in caught ? String(caught.code) : "voting-unavailable";
      setNotice(code); setConfirmation(null);
    } finally { lock.current = false; setBusy(false); }
  }
  async function configure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget), title = data.get("title"), method = data.get("method"), brief = data.get("proposalBrief");
    const configuration = { title: typeof title === "string" ? title : "", method: method as VotingMethod, proposalBrief: typeof brief === "string" ? brief : "" };
    if (!validConfiguration(configuration)) { setNotice("invalid-configuration"); return; }
    await perform(!round || round.status === "published" ? "create" : "configure", configuration);
  }
  if (archived) return null;
  const collecting = submissionState(schedule.schedule, schedule.now) === "open";
  const configurationForm = <form key={`${round?.id ?? "new"}:${round?.method}:${round?.title}:${round?.proposalBrief}`} onSubmit={event => void configure(event)} noValidate className="grid gap-5" aria-busy={busy}>
    <Input id="voting-round-title" name="title" label={t("roundTitle")} hint={t("clarity.titleHint")} required maxLength={120} defaultValue={round?.status === "draft" ? round.title : ""} disabled={busy} />
    <Input id="round-proposal-brief" name="proposalBrief" label={t("proposalBriefLabel")} hint={t("clarity.briefHint")} maxLength={2000} defaultValue={round?.status === "draft" ? round.proposalBrief : ""} disabled={busy} />
    <fieldset disabled={busy} className="m-0 grid gap-3 border-0 p-0"><legend className="mb-3 font-semibold">{t("chooseMethod")}</legend>
      {(["single", "approval", "ranked"] as const).map(method => <label key={method} htmlFor={`voting-method-${method}`} aria-label={t(`methods.${method}`)} className="flex min-h-11 items-start gap-3">
        <input id={`voting-method-${method}`} type="radio" name="method" value={method} defaultChecked={method === (round?.status === "draft" ? round.method : "single")} className="mt-1 h-5 w-5 shrink-0" />
        <span><strong>{t(`methods.${method}`)}</strong><span className="block">{t(`methodDescriptions.${method}`)}</span></span>
      </label>)}
    </fieldset>
    <div><Button type="submit" disabled={busy}>{t(busy ? "working" : !round || round.status === "published" ? "createRound" : "saveConfiguration")}</Button></div>
  </form>;
  return <div className="grid gap-6">
    {!round && <Card accent="yellow" className="grid gap-5"><h2>{t("manageTitle")}</h2><p className="m-0">{t("clarity.setupNote")}</p>{configurationForm}</Card>}
    {round?.status === "draft" && <>
      <RoundTimeline state={schedule} organiser={true} compact>
        <p className="m-0">{t(collecting ? "clarity.collectingNext" : "clarity.closedProposalsNext")}</p>
        <div className="flex flex-wrap gap-3">
          <Link href={{ pathname: "/giving", query: { view: "manage" } }} className={buttonClassName} data-variant="secondary">{t("editTimeline")}</Link>
          {!collecting && <Button disabled={busy || schedule.loading || schedule.failed || !schedule.schedule} onClick={() => setConfirmation("open")}>{t("openRound")}</Button>}
        </div>
        <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("clarity.temporaryTesting")}</summary>
          <div className="grid gap-3 pt-3"><p className="oc-muted m-0">{t("demoNote")}</p><div><Button variant="secondary" disabled={busy || !collecting || schedule.loading || schedule.failed} onClick={() => void perform("demo-proposals")}>{t(busy ? "working" : "addDemoProposals")}</Button></div></div>
        </details>
      </RoundTimeline>
      <Card flat accent="blue"><details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("clarity.editSettings")}</summary><div className="pt-4">{configurationForm}</div></details></Card>
    </>}
    {round?.status === "open" && <Card accent="mint" className="grid gap-4"><h2>{t(`states.${votingState(round, schedule.now)}`)}</h2><p className="m-0">{t("clarity.votingNext")}</p><div><Button disabled={busy} onClick={() => setConfirmation("close")}>{t("closeRound")}</Button></div></Card>}
    {round?.status === "closed" && <Card accent="yellow" className="grid gap-4"><h2>{t("clarity.publishTitle")}</h2><p className="m-0">{t("clarity.publishNext")}</p><div><Button disabled={busy} onClick={() => setConfirmation("publish")}>{t("publishResults")}</Button></div></Card>}
    {round?.status === "published" && <>
      <Card accent="mint" className="grid gap-4"><h2>{t("states.published")}</h2><p className="m-0">{t("clarity.publishedNext")}</p><div><Link href={{ pathname: "/results", query: { round: round.id } }} className={buttonClassName}>{t("viewPublishedResults")}</Link></div></Card>
      <Card flat accent="blue"><details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("clarity.nextRound")}</summary><div className="grid gap-4 pt-4"><p className="m-0">{t("clarity.setupNote")}</p>{configurationForm}</div></details></Card>
    </>}
    {notice && <p role={notice === "actionSaved" ? "status" : "alert"}>{notice === "actionSaved" ? t(notice) : t.has(`errors.${notice}`) ? t(`errors.${notice}`) : t("errors.voting-unavailable")}</p>}
    <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("clarity.howItWorks")}</summary>
      <div className="grid gap-4 pt-3">
        <ol className="m-0 grid gap-2 pl-5 list-decimal">{(["setup", "proposals", "review", "vote", "close", "results"] as const).map(step => <li key={step}>{t(`workflowSteps.${step}`)}</li>)}</ol>
        {round?.proposalBrief && <div><h3>{t("clarity.briefTitle")}</h3><p className="m-0 whitespace-pre-wrap break-words">{round.proposalBrief}</p></div>}
        <p className="m-0">{t("fundingRule")}</p><p className="m-0">{t("clarity.lockRule")}</p>
        <Link href="/rules">{t("clarity.groundRules")}</Link>
      </div>
    </details>
    <ConfirmationDialog open={confirmation !== null} title={t(`confirmActions.${confirmation ?? "open"}.title`)} description={t(`confirmActions.${confirmation ?? "open"}.text`)} confirmLabel={t(busy ? "working" : "confirmAction")} cancelLabel={t("cancel")} busy={busy} confirm={() => { if (confirmation) void perform(confirmation); }} cancel={() => { if (!busy) setConfirmation(null); }} />
  </div>;
}
