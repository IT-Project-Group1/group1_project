"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Card, Input, Badge } from "@/components/brand";
import { Link } from "@/i18n/routing";
import { useAccount } from "@/features/authentication/AccountContext";
import { freshAuthentication, lifecycleRequest, finishDeletion, type DeletionReceipt } from "./client";
import { UserManagementOverview, type OrganiserPanel } from "./UserManagementOverview";
import { CONFIRM_DELETE } from "./policy";

interface UserRow { uid: string; email: string; firstName: string; lastName: string; role: string; disabled: boolean; protected: boolean; pending: boolean; application: string | null; }
interface Catalogue { owner: boolean; recoveryReady: boolean; counts: { total: number; students: number; organisers: number; activeOrganisers: number; availableOrganiserSlots: number }; users: UserRow[]; jobs: { id: string; phase: string }[]; audit: { id: string; action: string; at: number }[]; }
export function UserManagement() {
  const t = useTranslations("Lifecycle"), { session, loading } = useAccount();
  const [panel, setPanel] = useState<OrganiserPanel | null>(null);
  const [data, setData] = useState<Catalogue | null>(null), [search, setSearch] = useState(""), [filter, setFilter] = useState("all"), [password, setPassword] = useState(""), [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [privateValue, setPrivateValue] = useState(""), [target, setTarget] = useState<UserRow | null>(null), [confirmation, setConfirmation] = useState(""), [preview, setPreview] = useState("");
  function choosePanel(next: OrganiserPanel) {
    setPanel(current => current === next ? null : next);
    setPassword(""); setPrivateValue(""); setTarget(null); setConfirmation(""); setPreview("");
  }
  async function reload() { setData(await lifecycleRequest<Catalogue>()); }
  useEffect(() => { if (session?.role === "organiser") void lifecycleRequest<Catalogue>().then(setData).catch(() => setError("failed")); }, [session?.id, session?.role]);
  async function act(action: string, uid?: string) {
    setBusy(true); setError(""); setPrivateValue("");
    try {
      await freshAuthentication(password);
      if (action === "preview-delete") {
        const result = await lifecycleRequest<{ proposalsRetained: number; notifications: number; applications: number; pendingUploadsRevoked: number }>({ action, uid });
        setPreview(t("previewSummary", result)); return;
      }
      if (action === "delete") {
        if (!preview || confirmation !== CONFIRM_DELETE || !window.confirm(t("finalDelete", { name: target?.firstName ?? "" }))) return;
        const receipt = await lifecycleRequest<DeletionReceipt>({ action, uid, confirmation });
        await finishDeletion(receipt); setTarget(null); setConfirmation(""); setPreview("");
      } else {
        if (!["invite", "resume-deletion"].includes(action) && !window.confirm(t("confirmAction"))) return;
        const result = await lifecycleRequest<{ token?: string; key?: string; link?: string }>({ action, uid, email, ...(action === "resume-deletion" ? { jobId: uid } : {}) });
        setPrivateValue(result.token ?? result.key ?? result.link ?? "");
      }
      await reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "failed"); }
    finally { setPassword(""); setBusy(false); }
  }
  const shown = data?.users.filter(user => `${user.firstName} ${user.lastName} ${user.email}`.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || filter === "disabled" && user.disabled || filter === "pending" && user.application === "pending" || filter === user.role)) ?? [];
  const known = ["capacity-reached", "protected-account", "recent-authentication-required", "invalid-invitation-email", "reset-in-progress", "job-busy"];
  return <div className="mx-auto grid w-full max-w-3xl gap-5 py-8">
    {loading ? <p role="status">{t("loading")}</p> : session?.role !== "organiser" ? <><h1>{t("users")}</h1><p>{t("organiserRequired")}</p></> : data ? <>
      <UserManagementOverview counts={data.counts} selected={panel} disabled={busy} onSelect={choosePanel} />
      <div id="organiser-administration-panel" hidden={!panel}>
      {panel && <section aria-labelledby="administration-panel-heading" className="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="administration-panel-heading">{t(panel === "invite" ? "overview.createInvitation" : "overview.manageOrganisers")}</h2><Button variant="secondary" disabled={busy} onClick={() => choosePanel(panel)}>{t("overview.back")}</Button></div>
    <Card flat className="grid gap-4"><Input id="admin-password" label={t("currentPassword")} type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} /><p className="oc-hint">{t("recentNote")}</p><Button variant="secondary" disabled={busy} onClick={() => void reload().catch(() => setError("failed"))}>{t("refresh")}</Button></Card>
    {panel === "accounts" && <div className="grid gap-4"><Input id="user-search" label={t("search")} value={search} onChange={event => setSearch(event.target.value)} /><label className="grid gap-2">{t("filter")}<select className="oc-input" value={filter} onChange={event => setFilter(event.target.value)}>{["all", "organiser", "applicant", "pending", "disabled"].map(value => <option key={value} value={value}>{t(`filters.${value}`)}</option>)}</select></label>
    <div className="grid gap-4 md:grid-cols-2">{shown.map(user => <Card key={user.uid} flat className="grid min-w-0 gap-4"><h2>{user.firstName} {user.lastName}</h2><p className="break-words">{user.email}</p><div className="flex flex-wrap gap-2"><Badge tone="info">{t(`filters.${["participant", "organiser", "applicant"].includes(user.role) ? user.role : "unregistered"}`)}</Badge>{user.disabled && <Badge tone="info">{t("filters.disabled")}</Badge>}{user.protected && <Badge tone="info">{t("protected")}</Badge>}{user.pending && <Badge tone="info">{t("claimsPending")}</Badge>}</div>
      {!user.protected && user.uid !== session.id && <div className="flex flex-wrap gap-3">{user.application === "pending" && ["approve", "reject"].map(action => <Button key={action} disabled={busy || !password} variant="secondary" onClick={() => void act(action, user.uid)}>{t(action)}</Button>)}
        {user.role !== "unregistered" && <><Button disabled={busy || !password} variant="secondary" onClick={() => void act(user.disabled ? "reactivate" : "suspend", user.uid)}>{t(user.disabled ? "reactivate" : "suspend")}</Button>{user.role === "organiser" && <Button disabled={busy || !password} variant="secondary" onClick={() => void act("demote", user.uid)}>{t("demote")}</Button>}{user.pending && <Button disabled={busy || !password} variant="secondary" onClick={() => void act("retry", user.uid)}>{t("resume")}</Button>}</>}
        {data?.owner && <><Button disabled={busy || !password} variant="secondary" onClick={() => void act("password-link", user.uid)}>{t("passwordReset")}</Button><Button disabled={busy} variant="secondary" onClick={() => { setTarget(user); setPreview(""); setConfirmation(""); }}>{t("deleteTitle")}</Button></>}
      </div>}
    </Card>)}</div></div>}
    {target && <Card accent="yellow" className="grid gap-4"><h2>{target.email}</h2><p>{t("deleteNote")}</p><Button disabled={busy || !password} onClick={() => void act("preview-delete", target.uid)}>{t("preview")}</Button>{preview && <><p>{preview}</p><Input id="admin-confirmation" label={t("typeConfirmation", { text: CONFIRM_DELETE })} value={confirmation} onChange={event => setConfirmation(event.target.value)} /><Button disabled={busy || !password || confirmation !== CONFIRM_DELETE} onClick={() => void act("delete", target.uid)}>{t("deleteTitle")}</Button></>}<Button variant="secondary" onClick={() => setTarget(null)}>{t("cancel")}</Button></Card>}
    {panel === "invite" && <Card flat className="grid gap-4"><p>{t("invitationNote")}</p><Input id="invite-email" label={t("email")} type="email" value={email} onChange={event => setEmail(event.target.value)} /><Button disabled={busy || !password || !email} onClick={() => void act("invite")}>{t("invite")}</Button></Card>}
    {panel === "accounts" && data.owner && <details><summary className="min-h-11 cursor-pointer py-2">{t("ownerRecovery")}</summary><Card flat accent="yellow" className="mt-4 grid gap-4"><p>{t(data.recoveryReady ? "keyReady" : "keyMissing")}</p><p>{t("keyWarning")}</p><Button disabled={busy || !password} onClick={() => void act("enable-recovery")}>{t("rotateKey")}</Button><Link href="/owner-recovery">{t("openRecovery")}</Link>{data.jobs.map(job => <Button key={job.id} variant="secondary" disabled={busy || !password} onClick={() => void act("resume-deletion", job.id)}>{t("resume")} · {t(`phases.${job.phase}`)}</Button>)}</Card></details>}
    {privateValue && <Card accent="yellow" className="grid gap-4"><p>{t("privateValue")}</p><Input id="private-value" label={t("privateValueLabel")} readOnly value={privateValue} autoComplete="off" /><Button variant="secondary" onClick={() => setPrivateValue("")}>{t("hide")}</Button></Card>}
    {panel === "accounts" && <details><summary className="min-h-11 cursor-pointer py-2">{t("audit")}</summary><ul>{data.audit.map(event => <li key={event.id}>{new Date(event.at).toISOString()} · {t.has(`auditActions.${event.action}`) ? t(`auditActions.${event.action}`) : t("auditOther")}</li>)}</ul></details>}
      </section>}
      </div>
    </> : !error && <><h1>{t("users")}</h1><p role="status">{t("loading")}</p></>}
    {error && <p role="alert">{t(known.includes(error) ? `messages.${error}` : "failed")}</p>}
  </div>;
}
