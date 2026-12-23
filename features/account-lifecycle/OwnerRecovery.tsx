"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Card, Input, buttonClassName } from "@/components/brand";
import { Link } from "@/i18n/routing";
import { lifecycleRequest } from "./client";
import { CONFIRM_RESET } from "./policy";
interface PreviewAccount { uid: string; email: string; notifications: number; applications: number; proposalsRetained: number; pendingUploadsRevoked: number; }
export function OwnerRecovery() {
  const t = useTranslations("Lifecycle");
  const [jobs, setJobs] = useState<{ id: string; phase: string }[]>([]);
  const [accounts, setAccounts] = useState<PreviewAccount[]>([]);
  const [key, setKey] = useState(""), [email, setEmail] = useState(""), [token, setToken] = useState(""), [fingerprint, setFingerprint] = useState(""), [count, setCount] = useState(0), [confirmation, setConfirmation] = useState(""), [resetId, setResetId] = useState(""), [busy, setBusy] = useState(false), [status, setStatus] = useState("");
  async function act(action: string, jobId?: string) {
    setBusy(true); setStatus(""); setToken("");
    try {
      if (action === "reset" && (confirmation !== CONFIRM_RESET || !fingerprint || !window.confirm(t("resetFinal")))) return;
      const result = await lifecycleRequest<{ token?: string; fingerprint?: string; accounts?: PreviewAccount[]; resetId?: string; complete?: boolean; jobs?: { id: string; phase: string }[] }>({ action, key, email, confirmation, fingerprint, resetId, jobId }, true);
      if (result.jobs) setJobs(result.jobs);
      if (result.token) setToken(result.token);
      if (result.fingerprint) { setFingerprint(result.fingerprint); setCount(result.accounts?.length ?? 0); setAccounts(result.accounts ?? []); }
      if (result.resetId) setResetId(result.resetId);
      if (action === "status" && !result.resetId) setResetId("");
      if (action === "resume") {
        for (let step = 0; step < 15 && !result.complete; step++) {
          const next = await lifecycleRequest<{ complete?: boolean }>({ action: "resume", key, resetId }, true);
          result.complete = next.complete;
        }
      }
      if (action === "resume-deletion") {
        for (let step = 0; step < 6 && !result.complete; step++) result.complete = (await lifecycleRequest<{ complete: boolean }>({ action, key, jobId }, true)).complete;
        if (result.complete) { setJobs(current => current.filter(job => job.id !== jobId)); setStatus("messages.deleted"); }
      } else if (result.complete) { setStatus("resetComplete"); setResetId(""); setFingerprint(""); }
      if (action === "status" && !result.resetId) setStatus("noReset");
    } catch { setStatus("recoveryFailed"); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto grid max-w-2xl gap-6 py-8"><h1>{t("ownerRecovery")}</h1><Card accent="yellow" className="grid gap-4"><p>{t("recoveryNote")}</p><Input id="offline-key" label={t("recoveryKey")} type="password" autoComplete="off" value={key} onChange={event => setKey(event.target.value)} /><Button disabled={busy || !key} variant="secondary" onClick={() => void act("status")}>{t("findReset")}</Button></Card>
    {jobs.length > 0 && <Card flat accent="yellow" className="grid gap-4"><p>{t("resumeNote")}</p>{jobs.map(job => <Button key={job.id} disabled={busy || !key} onClick={() => void act("resume-deletion", job.id)}>{t("resume")} · {t(`phases.${job.phase}`)}</Button>)}</Card>}
    <Card flat className="grid gap-4"><h2>{t("bootstrap")}</h2><p>{t("bootstrapNote")}</p><Input id="bootstrap-email" label={t("email")} type="email" value={email} onChange={event => setEmail(event.target.value)} /><Button disabled={busy || !key || !email} onClick={() => void act("invite")}>{t("invite")}</Button>{token && <><p>{t("privateValue")}</p><Input id="bootstrap-token" label={t("privateValueLabel")} value={token} readOnly /><Link className={buttonClassName} href="/sign-up">{t("registerYourself")}</Link></>}</Card>
    <Card flat accent="yellow" className="grid gap-4"><h2>{t("resetTitle")}</h2><p>{t("resetNote")}</p><Button disabled={busy || !key} variant="secondary" onClick={() => void act("preview")}>{t("preview")}</Button>{fingerprint && <><p>{t("resetSummary", { count })}</p><ul>{accounts.map(account => <li key={account.uid} className="break-words">{account.email || account.uid} ? {t("previewSummary", { notifications: account.notifications, applications: account.applications, pendingUploadsRevoked: account.pendingUploadsRevoked, proposalsRetained: account.proposalsRetained })}</li>)}</ul><Input id="reset-confirmation" label={t("typeConfirmation", { text: CONFIRM_RESET })} value={confirmation} onChange={event => setConfirmation(event.target.value)} /><Button disabled={busy || confirmation !== CONFIRM_RESET} onClick={() => void act("reset")}>{t("resetTitle")}</Button></>}{resetId && <><p>{t("resetProgress")}</p><Button disabled={busy || !key} onClick={() => void act("resume")}>{t("resume")}</Button></>}</Card>
    {status && <p role="status">{t(status)}</p>}<Link href="/account/edit">{t("editProfile")}</Link>
  </div>;
}
