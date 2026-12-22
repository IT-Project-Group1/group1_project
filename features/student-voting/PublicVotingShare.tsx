"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { create } from "qrcode";
import { Button, Card, Input, buttonClassName } from "@/components/brand";
import { Link } from "@/i18n/routing";
import type { VotingRound } from "./provider";
import styles from "./PublicVotingShare.module.css";
import { onlineTesting } from "@/lib/config/environment";

function RoundQr({ url, label }: { url: string; label: string }) {
  const { modules } = create(url, { errorCorrectionLevel: "M" });
  const paths: string[] = [];
  for (let row = 0; row < modules.size; row++) for (let col = 0; col < modules.size; col++) {
    if (modules.get(row, col)) paths.push(`M${col + 4},${row + 4}h1v1h-1z`);
  }
  return <svg role="img" aria-label={label} viewBox={`0 0 ${modules.size + 8} ${modules.size + 8}`} className={styles.qr} shapeRendering="crispEdges"><rect width="100%" height="100%" className={styles.background} /><path d={paths.join("")} className={styles.modules} /></svg>;
}
export function PublicVotingShare({ round }: { round: VotingRound }) {
  const t = useTranslations("Voting"), locale = useLocale();
  const [url, setUrl] = useState(""), [copied, setCopied] = useState<"copied" | "copyFailed" | null>(null);
  useEffect(() => { setUrl(`${window.location.origin}/${locale}/public-voting?round=${encodeURIComponent(round.id)}`); }, [locale, round.id]);
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied("copied"); }
    catch { setCopied("copyFailed"); }
  }
  return <Card accent="blue" className="grid min-w-0 gap-4">
    <h2>{t("public.shareTitle")}</h2><p className="m-0">{t(round.status === "draft" ? "public.beforeOpening" : "public.shareNote")}</p>
    {url && <RoundQr url={url} label={t("public.qrLabel", { title: round.title })} />}
    <Input id="public-voting-link" label={t("public.linkLabel")} value={url} readOnly onFocus={event => event.currentTarget.select()} />
    <div className="flex flex-wrap gap-3"><Button variant="secondary" disabled={!url} onClick={() => void copy()}>{t("public.copy")}</Button><Link href={{ pathname: "/public-voting", query: { round: round.id } }} className={buttonClassName} data-variant="secondary">{t("public.openLink")}</Link></div>
    {copied && <p role="status" className="oc-hint m-0">{t(`public.${copied}`)}</p>}
    <p className="oc-hint m-0">{t(onlineTesting() ? "public.networkOnlineNote" : "public.networkNote")}</p>
  </Card>;
}
