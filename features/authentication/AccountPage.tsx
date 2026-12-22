"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge, Button, Card, buttonClassName } from "@/components/brand";
import { Link } from "@/i18n/routing";
import { useAccount } from "./AccountContext";

export function AccountPage() {
  const t = useTranslations("Account");
  const account = useAccount();
  const { session, loading, unavailable } = account;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function leave() { setBusy(true); setFailed(false); try { await account.signOut(); } catch { setFailed(true); } finally { setBusy(false); } }
  return <div className="mx-auto grid w-full max-w-2xl gap-6 py-8"><h1>{t("accountTitle")}</h1>{loading ? <p role="status">{t("loading")}</p> : unavailable ? <Card accent="yellow" role="alert">{t("connectionError")}</Card> : session ? <Card accent="mint" className="grid gap-5"><dl className="m-0 grid gap-4"><div><dt className="font-semibold">{t("firstName")}</dt><dd className="m-0 break-words">{session.firstName}</dd></div><div><dt className="font-semibold">{t("lastName")}</dt><dd className="m-0 break-words">{session.lastName}</dd></div><div><dt className="font-semibold">{t("email")}</dt><dd className="m-0 break-words">{session.email}</dd></div><div><dt className="font-semibold">{t("role")}</dt><dd className="m-0"><Badge tone="info">{t(`roles.${session.role}`)}</Badge></dd></div></dl><p>{t(session.role === "organiser" ? "organiserInfo" : session.role === "applicant" ? "applicantInfo" : "participantInfo")}</p><div className="flex flex-wrap gap-4"><Link href="/account/edit" className={buttonClassName} data-variant="secondary">{t("editNameTitle")}</Link><Button variant="secondary" onClick={() => void leave()} disabled={busy}>{t(busy ? "working" : "signOut")}</Button></div>{failed && <p role="alert">{t("connectionError")}</p>}</Card> : <Card accent="blue" className="grid gap-4"><p>{t("signedOut")}</p><div className="flex flex-wrap gap-4"><Link href="/sign-in" className={buttonClassName}>{t("signIn")}</Link><Link href="/sign-up" className={buttonClassName} data-variant="secondary">{t("signUp")}</Link></div></Card>}</div>;
}
