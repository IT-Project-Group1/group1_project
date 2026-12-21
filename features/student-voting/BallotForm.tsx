"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Badge, Button, Card, Input } from "@/components/brand";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { ProposalPicture } from "@/features/project-proposals";
import { validChoices } from "./logic";
import type { VotingProvider, VotingRound } from "./provider";
import styles from "./BallotForm.module.css";

export function BallotForm({ round, provider, enabled, saved, publicVoting = false }: { round: VotingRound; provider: Pick<VotingProvider, "cast">; enabled: boolean; saved: () => void; publicVoting?: boolean }) {
  const t = useTranslations("Voting");
  const [choices, setChoices] = useState<string[]>([]), [ranks, setRanks] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<string[] | null>(null), [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const enteredRanks = round.projectIds.filter(id => Number.isInteger(Number(ranks[id])) && Number(ranks[id]) >= 1 && Number(ranks[id]) <= round.projectIds.length).length;
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled || submitted || lock.current) return;
    let ballot = choices;
    if (round.method === "ranked") {
      const ordered = round.projectIds.map(id => ({ id, rank: Number(ranks[id]) }));
      const complete = ordered.every(value => Number.isInteger(value.rank) && value.rank >= 1 && value.rank <= round.projectIds.length)
        && new Set(ordered.map(value => value.rank)).size === round.projectIds.length;
      ballot = complete ? ordered.sort((a, b) => a.rank - b.rank).map(value => value.id) : [];
    }
    if (!validChoices(round.method, round.projectIds, ballot)) { setError("invalid-ballot"); return; }
    setError(null); setPending([...ballot]);
  }
  async function confirm() {
    if (lock.current || !pending || !enabled) return;
    lock.current = true; setBusy(true);
    try { await provider.cast(round.id, pending); setSubmitted(true); setPending(null); saved(); }
    catch (caught) {
      const code = typeof caught === "object" && caught !== null && "code" in caught ? String(caught.code) : "voting-unavailable";
      setError(code === "already-voted" || code === "voting-not-open" ? code : "cast-failed");
      setPending(null); saved();
    } finally { lock.current = false; setBusy(false); }
  }
  return <Card accent="mint" className="grid gap-5">
    <h2>{t("ballotTitle")}</h2><p className="m-0">{t(`instructions.${round.method}`, { count: round.projectIds.length })}</p>
    <p className="oc-muted m-0">{t("finalBallotNote")}</p>
    <form onSubmit={review} noValidate className="grid gap-5" aria-busy={busy}>
      <fieldset className="m-0 grid min-w-0 gap-4 border-0 p-0" disabled={!enabled || busy || submitted}>
        <legend className="mb-3 font-semibold">{t("chooseProjects")}</legend>
        {round.projects.map(project => <Card key={project.id} flat accent="blue" className="grid min-w-0 gap-3">
          {round.method === "ranked" ? <>
            <h3 className="break-words">{project.title}</h3>
            <Input id={`rank-${project.id}`} type="number" inputMode="numeric" min={1} max={round.projects.length} step={1} label={t("rankFor", { title: project.title })} required value={ranks[project.id] ?? ""} onChange={event => { setRanks({ ...ranks, [project.id]: event.target.value }); setError(null); }} />
          </> : <label className={styles.choice} data-selected={choices.includes(project.id)}>
            <input type={round.method === "single" ? "radio" : "checkbox"} name="projects" value={project.id} className="mt-1 h-5 w-5 shrink-0" checked={choices.includes(project.id)} onChange={event => {
              setChoices(round.method === "single" ? [project.id] : event.target.checked ? [...choices, project.id] : choices.filter(id => id !== project.id)); setError(null);
            }} /><span className="min-w-0 grow break-words font-semibold">{project.title}</span>
            {choices.includes(project.id) && <Badge tone="success">{t("ballotFeedback.selected")}</Badge>}
          </label>}
          <details><summary className="min-h-11 cursor-pointer py-2">{t("projectDetails")}</summary>{project.image && (publicVoting ? <Image src={`/api/voting/public/image?round=${encodeURIComponent(round.id)}&project=${encodeURIComponent(project.id)}`} alt={project.title} width={project.image.width} height={project.image.height} unoptimized className="h-auto max-h-80 w-full object-contain" /> : <ProposalPicture image={project.image} title={project.title} />)}<p className="break-words whitespace-pre-wrap">{project.description}</p></details>
        </Card>)}
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="oc-hint m-0" role="status" aria-live="polite" aria-atomic="true">{t(round.method === "ranked" ? "ballotFeedback.ranksEntered" : "ballotFeedback.selectionCount", { count: round.method === "ranked" ? enteredRanks : choices.length, total: round.projectIds.length })}</p>
        <Button type="submit" disabled={!enabled || busy || submitted}>{t(busy || submitted ? "working" : "reviewBallot")}</Button>
      </div>
      {error && <p role="alert">{t(`errors.${error}`)}</p>}
    </form>
    <ConfirmationDialog open={pending !== null} title={t("confirmBallotTitle")} description={t("confirmBallotText")} confirmLabel={t(busy ? "working" : "submitFinalBallot")} cancelLabel={t("backToBallot")} busy={busy} confirm={() => void confirm()} cancel={() => { if (!busy) setPending(null); }}>
      <ol className="m-0 list-decimal pl-5">{pending?.map(id => <li key={id} className="break-words">{round.projects.find(project => project.id === id)?.title}</li>)}</ol>
      {!enabled && <p role="alert">{t("errors.voting-not-open")}</p>}
    </ConfirmationDialog>
  </Card>;
}
