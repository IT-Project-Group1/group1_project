"use client";
import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { doc, onSnapshot } from "firebase/firestore";
import { Badge, Button, Card, buttonClassName } from "@/components/brand";
import { useAccount } from "@/features/authentication";
import { getDemoServices } from "@/lib/firebase/client";
import { Link } from "@/i18n/routing";
import { createApprovalProvider } from "./api-provider";
import { useNotifications } from "./useNotifications";
import type { ApprovalOverview } from "./provider";

export function ApprovalWorkspace() {
  const account = useAccount(), t = useTranslations("OrganiserApproval"), format = useFormatter();
  const [provider] = useState(createApprovalProvider), [state, setState] = useState<{ uid: string; data: ApprovalOverview | null; failed: boolean }>({ uid: "", data: null, failed: false });
  const [revision, setRevision] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const uid = account.session?.id, role = account.session?.role, notifications = useNotifications();
  useEffect(() => {
    if (!uid || role !== "applicant") return;
    return onSnapshot(doc(getDemoServices().db, "givingOrganiserRequests", uid), snapshot => {
      setRevision(value => value + 1);
      if (snapshot.data()?.status === "approved") void provider.refreshClaims().catch(() => setError("refresh-required"));
    }, () => setError("unavailable"));
  }, [uid, role, provider]);
  useEffect(() => {
    if (!uid || (role !== "organiser" && role !== "applicant")) return;
    let active = true;
    void provider.load().then(data => { if (active) setState({ uid, data, failed: false }); }, () => { if (active) setState({ uid, data: null, failed: true }); });
    return () => { active = false; };
  }, [uid, role, provider, revision, notifications.revision]);
  async function act(id: string, decision?: "approved" | "rejected") {
    if (busy) return; setBusy(true); setError(null);
    try { if (decision) await provider.decide(id, decision); else await provider.markRead(id); setRevision(value => value + 1); }
    catch (error) { const code = error && typeof error === "object" && "code" in error ? String(error.code) : "unavailable"; setError(t.has(`errors.${code}`) ? code : "unavailable"); }
    finally { setBusy(false); }
  }
  const loaded = state.uid === uid ? state : null;
  return <section className="grid min-w-0 gap-5 py-6"><h1>{t("title")}</h1><p className="oc-lead m-0">{t(role === "organiser" ? "lead" : "applicantLead")}</p>
    <nav className="flex flex-wrap gap-3" aria-label={t("navigation")}><Link href={role === "organiser" ? "/voting" : "/account"} className={buttonClassName} data-variant="secondary">{t("back")}</Link><Button variant="secondary" disabled={busy} onClick={() => setRevision(value => value + 1)}>{t("refresh")}</Button></nav>
    {error && <p role="alert">{t(`errors.${error}`)}</p>}
    {account.loading ? <p role="status">{t("loading")}</p> : !uid ? <Card accent="blue"><Link href={{ pathname: "/sign-in", query: { role: "organiser" } }}>{t("signIn")}</Link></Card> : role !== "organiser" && role !== "applicant" ? <Card accent="blue">{t("restricted")}</Card> : !loaded ? <p role="status">{t("loading")}</p> : loaded.failed ? <p role="alert">{t("errors.unavailable")}</p> : !loaded.data?.requests.length ? <Card accent="blue">{t("empty")}</Card> : <ul className="m-0 grid min-w-0 list-none gap-4 p-0">{loaded.data.requests.map(row => <li key={row.uid}><Card flat className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="min-w-0 break-words">{row.firstName} {row.lastName}</h2><Badge>{t(`states.${row.status}`)}</Badge></div>
      <p className="m-0 break-all">{row.email}</p><p className="oc-hint m-0">{t("applied", { date: format.dateTime(row.createdAt, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Vienna" }) })}</p>
      {role === "organiser" && row.status === "pending" && <div className="flex flex-wrap gap-3"><Button disabled={busy} onClick={() => void act(row.uid, "approved")}>{t("approve")}</Button><Button variant="secondary" disabled={busy} onClick={() => void act(row.uid, "rejected")}>{t("reject")}</Button>{loaded.data?.notifications.some(note => note.id === row.uid && !note.read) && <Button variant="secondary" disabled={busy} onClick={() => void act(row.uid)}>{t("markRead")}</Button>}</div>}
      {role === "applicant" && row.status === "approved" && <Button onClick={() => void provider.refreshClaims().catch(() => setError("refresh-required"))}>{t("activate")}</Button>}
    </Card></li>)}</ul>}
  </section>;
}
