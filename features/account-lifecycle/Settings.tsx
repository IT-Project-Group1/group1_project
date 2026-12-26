"use client";
import { useEffect, useRef, useState } from "react";
import { signOut, updatePassword } from "firebase/auth";
import { useTranslations } from "next-intl";
import { Button, Card, Input } from "@/components/brand";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { useRouter } from "@/i18n/routing";
import { getDemoServices } from "@/lib/firebase/client";
import { useAccount } from "@/features/authentication/AccountContext";
import { authenticationIsRecent, freshAuthentication, lifecycleRequest, finishDeletion, type DeletionReceipt } from "./client";

export function ProfileSecurity() {
  const t = useTranslations("Lifecycle"), { session } = useAccount(), router = useRouter();
  const [password, setPassword] = useState(""), [nextPassword, setNextPassword] = useState("");
  const [deletionPassword, setDeletionPassword] = useState(""), [needsPassword, setNeedsPassword] = useState(false), [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false), [status, setStatus] = useState(""), [receipt, setReceipt] = useState<DeletionReceipt | null>(null);
  const lock = useRef(false);
  useEffect(() => { try { const raw = localStorage.getItem("account-deletion-receipt"); if (raw) setReceipt(JSON.parse(raw) as DeletionReceipt); } catch { /* Corrupted browser storage must not block settings. */ } }, []);
  async function perform(action: "password" | "delete" | "resume") {
    if (lock.current) return;
    lock.current = true; setBusy(true); setStatus("");
    try {
      if (action === "password") {
        await freshAuthentication(password);
        const user = getDemoServices().auth.currentUser!;
        await updatePassword(user, nextPassword);
        await lifecycleRequest({ action: "revoke-sessions" });
        await signOut(getDemoServices().auth); setNextPassword(""); setStatus("passwordChanged");
      } else {
        if (action === "delete") {
          if (needsPassword) await freshAuthentication(deletionPassword);
          else if (!(await authenticationIsRecent())) { setNeedsPassword(true); return; }
        }
        const job = action === "resume" ? receipt! : await lifecycleRequest<DeletionReceipt>({ action: "delete", confirmed: true });
        setReceipt(job);
        try { localStorage.setItem("account-deletion-receipt", JSON.stringify(job)); } catch { /* The in-memory receipt still permits a retry. */ }
        await finishDeletion(job);
        try { localStorage.removeItem("account-deletion-receipt"); } catch { /* Completed receipts cannot authorise another deletion. */ }
        setReceipt(null); setConfirmOpen(false);
        try { await signOut(getDemoServices().auth); } finally { router.replace("/"); }
      }
    } catch (error) {
      const code = error instanceof Error ? error.message : "service-unavailable";
      if (action === "delete" && code === "recent-authentication-required") setNeedsPassword(true);
      setStatus(code);
    } finally { setPassword(""); setDeletionPassword(""); setBusy(false); lock.current = false; }
  }
  const known = ["passwordChanged", "deleted", "recent-authentication-required", "retry-required", "job-busy", "reset-in-progress", "confirmation-required", "deletion-already-started"];
  const feedback = status && <p role="status">{t(known.includes(status) ? `messages.${status}` : "failed")}</p>;
  return <>
    {session && <>
      <Card flat className="grid gap-4"><h2>{t("security")}</h2><Input id="current-password" label={t("currentPassword")} type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} />
        <form className="grid gap-4" onSubmit={event => { event.preventDefault(); void perform("password"); }}><Input id="new-password" label={t("newPassword")} type="password" autoComplete="new-password" minLength={8} required value={nextPassword} onChange={event => setNextPassword(event.target.value)} /><Button disabled={busy || !password}>{t("changePassword")}</Button></form>
      </Card>
      <Card flat accent="yellow" className="grid gap-4"><h2>{t("deleteTitle")}</h2><p>{t("deleteNote")}</p><Button variant="secondary" disabled={busy || !!receipt} onClick={() => { setStatus(""); setNeedsPassword(false); setDeletionPassword(""); setConfirmOpen(true); }}>{t("deleteTitle")}</Button></Card>
      <ConfirmationDialog open={confirmOpen} title={t("deleteTitle")} description={t("deleteConfirmDescription")} confirmLabel={t(busy ? "working" : "deleteTitle")} cancelLabel={t("cancel")} busy={busy} confirm={() => { if (!needsPassword || deletionPassword) void perform("delete"); }} cancel={() => { if (!busy) { setConfirmOpen(false); setDeletionPassword(""); setStatus(""); } }}>
        {needsPassword && <Input id="delete-password" label={t("currentPassword")} hint={t("deletePasswordHint")} type="password" autoComplete="current-password" value={deletionPassword} onChange={event => setDeletionPassword(event.target.value)} disabled={busy} required />}
        {feedback}
      </ConfirmationDialog>
    </>}
    {receipt && <Card accent="yellow" className="grid gap-4"><p>{t("resumeNote")}</p><Button disabled={busy} onClick={() => void perform("resume")}>{t("resume")}</Button></Card>}
    {!confirmOpen && feedback}
  </>;
}
