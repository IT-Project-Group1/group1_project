"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge, Button, Card, Input } from "@/components/brand";
import { useAccount } from "@/features/authentication";
import { submissionState, useRoundSchedule } from "@/features/round-schedule";
import { Link } from "@/i18n/routing";
import { buttonClassName } from "@/components/brand";
import { getProposalProvider } from "./client";
import { parseEuros, validateProposal } from "./validation";
import type { Proposal, ProposalErrors, ProposalImageUpload, ReviewDecision } from "./provider";
import { prepareProposalImage } from "./prepare-image";
import { ProposalPicture } from "./ProposalPicture";
import { canSubmitProposal } from "@/lib/proposal-source";

function formText(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

type Notice = "saved" | "loadError" | "saveError" | "imageSaveError" | "sessionError" | "reviewError" | "reviewed" | "published" | "publishError";

export function ProposalWorkspace({ view = "published" }: { view?: "published" | "submit" | "manage" }) {
  const t = useTranslations("Proposals");
  const format = useFormatter();
  const [provider] = useState(getProposalProvider);
  const [saved, setSaved] = useState<Proposal[]>([]);
  const [connected, setConnected] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [loading, setLoading] = useState(true);
  const { session, loading: accountLoading } = useAccount();
  const round = useRoundSchedule(session?.id, accountLoading);
  const organiserProvided = round.schedule?.proposalSource === "organisers";
  const collectionOpen = !round.loading && !round.failed && submissionState(round.schedule, round.now) === "open";
  const submissionsOpen = collectionOpen && canSubmitProposal(round.schedule?.proposalSource, session?.role);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [errors, setErrors] = useState<ProposalErrors>({});
  const lock = useRef(false);
  const [image, setImage] = useState<ProposalImageUpload | null>(null);
  const [imageSelected, setImageSelected] = useState(false), [preparingImage, setPreparingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const imageVersion = useRef(0), imageInput = useRef<HTMLInputElement | null>(null);
  async function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    imageInput.current = event.currentTarget;
    const version = ++imageVersion.current, file = event.currentTarget.files?.[0];
    setImage(null); setImageError(null); setImageSelected(!!file);
    if (!file) { setPreparingImage(false); return; }
    setPreparingImage(true);
    try { const prepared = await prepareProposalImage(file); if (version === imageVersion.current) setImage(prepared); }
    catch (error) {
      if (version === imageVersion.current) setImageError(error instanceof Error && error.message === "proposal_image_type" ? "imageTypeError" : error instanceof Error && error.message === "proposal_image_size" ? "imageSizeError" : "imageDecodeError");
    } finally { if (version === imageVersion.current) setPreparingImage(false); }
  }
  function removeImage() {
    imageVersion.current++; setImage(null); setImageSelected(false); setImageError(null); setPreparingImage(false);
    if (imageInput.current) imageInput.current.value = "";
  }

  useEffect(() => {
    if (accountLoading) return;
    return provider.watch(rows => {
      setSaved(rows); setConnected(true); setLoading(false);
    }, () => {
      setSaved([]); setConnected(false); setNotice("loadError"); setLoading(false);
    });
  }, [provider, accountLoading, session?.id, session?.role, refreshVersion]);

  function reconnect() {
    if (lock.current) return;
    setLoading(true); setConnected(false); setNotice(null);
    setRefreshVersion(value => value + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !connected || !session || !submissionsOpen || preparingImage || imageError) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      title: formText(data, "title"),
      description: formText(data, "description"),
      requestedCents: parseEuros(formText(data, "amount")),
    };
    const found = validateProposal(input);
    setErrors(found);
    setNotice(null);
    if (Object.keys(found).length) {
      const field = found.title ? "title" : found.description ? "description" : "amount";
      const element = form.elements.namedItem(field);
      if (element instanceof HTMLInputElement) element.focus();
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      await provider.submit(input, image ?? undefined);
      form.reset();
      removeImage();
      setNotice("saved");
    } catch { setNotice(image ? "imageSaveError" : "saveError"); }
    finally { lock.current = false; setBusy(false); }
  }

  async function review(id: string, decision: ReviewDecision) {
    if (lock.current || session?.role !== "organiser") return;
    lock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await provider.review(id, decision);
      setNotice("reviewed");
    } catch { setNotice("reviewError"); }
    finally { setBusy(false); lock.current = false; }
  }

  async function publish(id: string) {
    if (lock.current || session?.role !== "organiser") return;
    lock.current = true; setBusy(true); setNotice(null);
    try {
      await provider.publish(id);
      setNotice("published");
    } catch { setNotice("publishError"); }
    finally { lock.current = false; setBusy(false); }
  }

  const organiser = session?.role === "organiser";
  const managing = organiser && view === "manage";
  const scoped = round.schedule?.activeRoundId ? saved.filter(proposal => proposal.votingRoundId === round.schedule!.activeRoundId || (!proposal.votingRoundId && round.schedule!.includeLegacyProposals)) : saved;
  const visible = managing ? scoped : scoped.filter(proposal => proposal.status === "published");
  const disabled = busy || loading || accountLoading || !session || !connected || !submissionsOpen;
  const statusLabel = organiserProvided ? organiser ? collectionOpen ? "flow.preparationOpen" : "flow.preparationClosed" : "flow.organiserProjects"
    : collectionOpen ? "timeline.states.open" : "timeline.states.closed";
  return (
    <section className="grid gap-6" aria-labelledby="workspace-heading">
      <Card accent="blue" className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 id="workspace-heading" className="m-0 break-words">{round.schedule?.roundTitle ?? t("title")}</h1>
          {!round.loading && !round.failed && <Badge tone={organiserProvided && !organiser ? "info" : collectionOpen ? "success" : "neutral"}>{t(statusLabel)}</Badge>}
        </div>
        {round.loading && <p role="status" className="m-0">{t("timeline.loading")}</p>}
        {round.failed && <div className="grid gap-3"><p role="alert" className="m-0">{t("clarity.roundLoadError")}</p><div><Button variant="secondary" onClick={() => window.location.reload()}>{t("retry")}</Button></div></div>}
        {view === "submit" && round.schedule?.proposalBrief && <p className="m-0 whitespace-pre-wrap break-words">{round.schedule.proposalBrief}</p>}
        {session?.role === "participant" && <div><Link href="/voting" className={buttonClassName} data-variant="secondary">{t("clarity.goToVoting")}</Link></div>}
        {organiser && <div><Link href="/voting" className={buttonClassName} data-variant="secondary">{t("clarity.manageRound")}</Link></div>}
      </Card>
      <nav aria-label={t("sectionNavigation")} className="flex flex-wrap gap-3">
        <Link href="/giving" className={buttonClassName} data-variant={view === "published" ? "primary" : "secondary"} aria-current={view === "published" ? "page" : undefined}>{t("publishedTab")}</Link>
        {!round.loading && (!organiserProvided || organiser) && <Link href={{ pathname: "/giving", query: { view: "submit" } }} className={buttonClassName} data-variant={view === "submit" ? "primary" : "secondary"} aria-current={view === "submit" ? "page" : undefined}>{t(organiserProvided ? "flow.addProject" : "submitTab")}</Link>}
        {organiser && <Link href={{ pathname: "/giving", query: { view: "manage" } }} className={buttonClassName} data-variant={view === "manage" ? "primary" : "secondary"} aria-current={view === "manage" ? "page" : undefined}>{t("manageTab")}</Link>}
      </nav>
      {view === "manage" && !organiser && !accountLoading && <Card accent="yellow">{t("manageOnly")}</Card>}
      {accountLoading && <p role="status">{t("loading")}</p>}
      {(view === "published" || managing) && loading && <p role="status">{t("loading")}</p>}
      {!loading && !connected && <div><Button variant="secondary" onClick={reconnect} disabled={busy}>{t("retry")}</Button></div>}
      {view === "submit" && (organiserProvided && !organiser ? <Card accent="blue" className="grid gap-4"><h2>{t("flow.organiserProjects")}</h2><p className="m-0">{t("flow.studentNote")}</p><div><Link href="/voting" className={buttonClassName}>{t("clarity.goToVoting")}</Link></div></Card> : <Card accent="mint" className="grid gap-4">
        <h2>{t(organiserProvided ? "flow.addProject" : "formTitle")}</h2>
        {!accountLoading && !session && <div className="grid gap-3"><p className="m-0">{t("signInFirst")}</p><div><Link href="/sign-in" className={buttonClassName}>{t("signIn")}</Link></div></div>}
        {session && !round.loading && !round.failed && !submissionsOpen && <p className="m-0">{t(organiserProvided ? "flow.preparationClosedNote" : "clarity.closedFormNote")}</p>}
        <form onSubmit={submit} noValidate className={session && submissionsOpen ? "grid gap-4" : "hidden"} aria-busy={busy}>
          <Input id="proposal-title" name="title" label={t("fields.title")} hint={t("hints.title")} maxLength={120} required disabled={disabled} error={errors.title ? t("errors.title") : undefined} />
          <Input id="proposal-description" name="description" label={t("fields.description")} hint={t("hints.description")} maxLength={2000} required disabled={disabled} error={errors.description ? t("errors.description") : undefined} />
          <Input id="proposal-amount" name="amount" label={t("fields.amount")} hint={t("hints.amount")} inputMode="decimal" required disabled={disabled} error={errors.requestedCents ? t("errors.amount") : undefined} />
          <Input id="proposal-image" name="image" type="file" label={t("imageLabel")} hint={t("imageHint")} accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={event => void chooseImage(event)} error={imageError ? t(imageError) : undefined} />
          {preparingImage && <p role="status">{t("imagePreparing")}</p>}
          {image && <div className="grid gap-3"><p className="m-0 font-semibold">{t("imagePreview")}</p><ProposalPicture preview={image} title={t("formTitle")} /></div>}
          {imageSelected && <div><Button variant="secondary" disabled={busy} onClick={removeImage}>{t("removeImage")}</Button></div>}
          <p className="oc-muted m-0">{t("requestNote")}</p>
          <div><Button type="submit" disabled={disabled || preparingImage || !!imageError}>{busy ? t("working") : t(organiserProvided ? "flow.saveProject" : "submit")}</Button></div>
        </form>
      </Card>)}
      {notice && <p role={notice === "saved" || notice === "reviewed" || notice === "published" ? "status" : "alert"} className="m-0">{t(notice === "saved" && organiserProvided ? "flow.saved" : notice)}</p>}
      {notice === "saved" && organiserProvided && organiser && <div><Link href={{ pathname: "/giving", query: { view: "manage" } }} className={buttonClassName}>{t("flow.reviewProjects")}</Link></div>}
      {(view === "published" || managing) && !round.loading && !round.failed && <div className="grid gap-4">
        <h2 className="sr-only">{t(managing ? "organiserListTitle" : "publishedListTitle", { count: visible.length })}</h2>
        {managing && <details><summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("clarity.reviewHelp")}</summary><p>{t(organiserProvided ? "flow.publishHelp" : "reviewProcess")}</p></details>}
        {!loading && connected && visible.length === 0 && <Card accent="blue">{t(managing ? "empty" : "noPublished")}</Card>}
        <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2">
          {visible.map((proposal, index) => (
            <li key={proposal.id} data-reveal="true" data-reveal-index={index % 3}>
              <Card accent={proposal.status === "published" ? "mint" : "blue"} data-motion={managing ? "none" : "lift"} className="grid gap-3">
                {managing && <div><Badge tone={proposal.status === "published" ? "success" : proposal.status === "rejected" ? "neutral" : proposal.status === "shortlisted" ? "info" : "warning"}>{t(organiserProvided && proposal.status === "submitted" ? "flow.draftProject" : `statuses.${proposal.status}`)}</Badge></div>}
                <h3 className="break-words">{proposal.title}</h3>
                {proposal.image && <ProposalPicture image={proposal.image} title={proposal.title} />}
                <p className="m-0 break-words whitespace-pre-wrap">{proposal.description}</p>
                <p className="m-0">{t("clarity.requested", { amount: format.number(proposal.requestedCents / 100, { style: "currency", currency: "EUR" }) })}</p>
                {managing && <details><summary className="min-h-11 cursor-pointer py-2">{t("clarity.proposalDetails")}</summary><div className="grid gap-2 pt-2"><p className="oc-muted m-0">{t("reference", { id: proposal.id })}</p><p className="oc-muted m-0">{t(proposal.status === "published" ? "locked" : "editable")}</p></div></details>}
                {managing && proposal.status !== "published" && (
                  <div className="flex flex-wrap gap-4" role="group" aria-label={t("reviewProject", { title: proposal.title })}>
                    {!organiserProvided && <Button onClick={() => void review(proposal.id, "shortlisted")} disabled={busy || loading || proposal.status === "shortlisted"}>{t("approve")}</Button>}
                    <Button variant="secondary" onClick={() => void review(proposal.id, "rejected")} disabled={busy || loading || proposal.status === "rejected"}>{t("reject")}</Button>
                    {proposal.status !== "submitted" && (!organiserProvided || proposal.status === "rejected") && <Button variant="secondary" onClick={() => void review(proposal.id, "submitted")} disabled={busy || loading}>{t("returnToReview")}</Button>}
                    {(proposal.status === "shortlisted" || (organiserProvided && proposal.status === "submitted")) && <Button onClick={() => void publish(proposal.id)} disabled={busy || loading}>{t("publish")}</Button>}
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
        {managing && !loading && connected && visible.some(proposal => proposal.status === "published") && <Card accent="mint" className="grid gap-4">
          <h2>{t("votingNext.title")}</h2><p className="m-0">{t("votingNext.note")}</p>
          <div><Link href="/voting" className={buttonClassName}>{t("votingNext.continue")}</Link></div>
        </Card>}
      </div>}
    </section>
  );
}
