"use client";
import { useEffect, useState } from "react";
import { signOut, updatePassword } from "firebase/auth";
import { useTranslations } from "next-intl";
import { Button, Card, Input } from "@/components/brand";
import { getDemoServices } from "@/lib/firebase/client";
import { useAccount } from "@/features/authentication/AccountContext";
import { freshAuthentication, lifecycleRequest, finishDeletion, type DeletionReceipt } from "./client";
import { CONFIRM_DELETE } from "./policy";

export function ProfileSecurity() {
  const t = useTranslations("Lifecycle"), { session } = useAccount();
  const [password, setPassword] = useState(""), [nextPassword, setNextPassword] = useState(""), [confirmation, setConfirmation] = useState(""), [recoveryKey, setRecoveryKey] = useState("");
  const [busy, setBusy] = useState(false), [status, setStatus] = useState(""), [preview, setPreview] = useState<string>(""), [receipt, setReceipt] = useState<DeletionReceipt | null>(null);
  useEffect(() => { try { const raw = localStorage.getItem("account-deletion-receipt"); if (raw) setReceipt(JSON.parse(raw) as DeletionReceipt); } catch { /* Corrupted browser storage must not block settings. */ } }, []);
  async function perform(action: "password" | "preview" | "delete" | "resume") {
    setBusy(true); setStatus("");
    try {
      if (action !== "resume") await freshAuthentication(password);
      if (action === "password") {
        const user = getDemoServices().auth.currentUser!;
        await updatePassword(user, nextPassword);
        await lifecycleRequest({ action: "revoke-sessions" });
        await signOut(getDemoServices().auth); setNextPassword(""); setStatus("passwordChanged");
      } else if (action === "preview") {
        const data = await lifecycleRequest<{ proposalsRetained: number; notifications: number; applications: number; pendingUploadsRevoked: number }>({ action: "preview-delete" });
        setPreview(t("previewSummary", data));
      } else {
        if (action === "delete" && (!preview || confirmation !== CONFIRM_DELETE || !window.confirm(t("finalDelete", { name: session?.firstName ?? "" })))) return;
        const job = action === "resume" ? receipt! : await lifecycleRequest<DeletionReceipt>({ action: "delete", confirmation, recoveryKey });
        setReceipt(job); localStorage.setItem("account-deletion-receipt", JSON.stringify(job));
        await finishDeletion(job);
        localStorage.removeItem("account-deletion-receipt"); setReceipt(null);
        await signOut(getDemoServices().auth); setStatus("deleted");
      }
    } catch (error) { setStatus(error instanceof Error ? error.message : "service-unavailable"); }
    finally { setPassword(""); setRecoveryKey(""); setBusy(false); }
  }
  const known = ["passwordChanged", "deleted", "recent-authentication-required", "recovery-denied", "retry-required", "job-busy", "reset-in-progress", "confirmation-required", "deletion-already-started"];
  return <>
    {session && <>
      <Card flat className="grid gap-4"><h2>{t("security")}</h2><Input id="current-password" label={t("currentPassword")} type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} />
        <form className="grid gap-4" onSubmit={event => { event.preventDefault(); void perform("password"); }}><Input id="new-password" label={t("newPassword")} type="password" autoComplete="new-password" minLength={8} required value={nextPassword} onChange={event => setNextPassword(event.target.value)} /><Button disabled={busy || !password}>{t("changePassword")}</Button></form>
      </Card>
      <Card flat accent="yellow" className="grid gap-4"><h2>{t("deleteTitle")}</h2><p>{t("deleteNote")}</p><Button variant="secondary" disabled={busy || !password} onClick={() => void perform("preview")}>{t("preview")}</Button>
        {preview && <><p>{preview}</p><Input id="delete-confirmation" label={t("typeConfirmation", { text: CONFIRM_DELETE })} value={confirmation} onChange={event => setConfirmation(event.target.value)} /><Input id="self-recovery" type="password" autoComplete="off" label={t("ownerKeyIfRequired")} value={recoveryKey} onChange={event => setRecoveryKey(event.target.value)} /><Button disabled={busy || confirmation !== CONFIRM_DELETE || !password} onClick={() => void perform("delete")}>{t("deleteTitle")}</Button></>}
      </Card>
    </>}
    {receipt && <Card accent="yellow" className="grid gap-4"><p>{t("resumeNote")}</p><Button disabled={busy} onClick={() => void perform("resume")}>{t("resume")}</Button></Card>}
    {status && <p role="status">{t(known.includes(status) ? `messages.${status}` : "failed")}</p>}
  </>;
}
