"use client";

import { useTranslations } from "next-intl";
import { Button, Card, buttonClassName } from "@/components/brand";
import { Link } from "@/i18n/routing";
import type { VotingRound } from "./provider";
import { canShareVoting } from "./round-navigation";
import { onlineTesting } from "@/lib/config/environment";

export function RoundMenu({ round, readyToOpen, counted, now }: {
  round: VotingRound | null; readyToOpen: boolean; counted: boolean; now: number;
}) {
  const t = useTranslations("Voting");
  const canCreate = !round || round.status === "published";
  const primary = canCreate ? "new" : round.status === "draft" ? readyToOpen ? "open" : "proposals" : round.status === "open" ? "close" : counted ? "publish" : "count";
  const items: { id: string; label: string; href: { pathname: string; query?: Record<string, string> }; enabled?: boolean }[] = [];
  if (round?.status === "draft") items.push(
    { id: "proposals", label: "menu.proposals", href: { pathname: "/voting", query: { panel: "proposals" } } },
    { id: "review", label: "editTimeline", href: { pathname: "/giving", query: { view: "manage" } } },
    { id: "settings", label: "screens.settingsLink", href: { pathname: "/voting", query: { panel: "settings" } } },
    { id: "open", label: "openRound", href: { pathname: "/voting", query: { panel: "open" } }, enabled: readyToOpen },
  );
  if (round?.status === "open") items.push({ id: "close", label: "closeRound", href: { pathname: "/voting", query: { panel: "close" } } });
  if (round?.status === "closed") items.push(
    { id: "count", label: counted ? "counting.review" : "counting.countAndReview", href: { pathname: "/voting", query: { panel: "count" } } },
    { id: "publish", label: "publishResults", href: { pathname: "/voting", query: { panel: "publish" } }, enabled: counted },
  );
  if (canShareVoting(round, now)) items.push({ id: "share", label: "menu.share", href: { pathname: "/voting", query: { panel: "share" } } });
  if (round?.status === "draft" && !onlineTesting()) items.push({ id: "testing", label: "screens.testingLink", href: { pathname: "/voting", query: { panel: "testing" } } });
  return <div className="grid min-w-0 gap-6">
    {items.length > 0 && <Card accent="blue" className="grid min-w-0 gap-4">
      <h2>{t("dashboard.currentActions")}</h2>
      <nav aria-label={t("dashboard.currentActions")} className="flex min-w-0 flex-wrap gap-3">
        {items.map(item => item.enabled === false ? <Button key={item.id} variant="secondary" disabled className="min-w-0 whitespace-normal text-center">{t(item.label)}</Button>
          : <Link key={item.id} href={item.href} className={`${buttonClassName} min-w-0 whitespace-normal text-center`} data-variant={item.id === primary ? "primary" : "secondary"}>{t(item.label)}</Link>)}
      </nav>
    </Card>}
    <nav aria-label={t("screens.roundTools")} className="grid min-w-0 gap-5 md:grid-cols-2">
      <Card flat={!canCreate} accent="lavender" data-motion={canCreate ? "lift" : "none"} className="flex min-w-0 flex-col items-start gap-4">
        <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 5v14M5 12h14" /></svg>
        <h2>{t("createRound")}</h2>
        <p className="oc-hint m-0 grow">{t("dashboard.createNote")}</p>
        {canCreate ? <Link href={{ pathname: "/voting", query: { panel: "new" } }} className={buttonClassName}>{t("createRound")}</Link> : <><Button disabled variant="secondary">{t("createRound")}</Button><p className="oc-hint m-0">{t("errors.finish-current-round")}</p></>}
      </Card>
      <Card flat accent="blue" data-motion="lift" className="flex min-w-0 flex-col items-start gap-4">
        <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M8 9v11" /></svg>
        <h2>{t("dashboard.browse")}</h2>
        <p className="oc-hint m-0 grow">{t("dashboard.browseNote")}</p>
        <Link href={{ pathname: "/voting", query: { panel: "history" } }} className={buttonClassName} data-variant="secondary">{t("dashboard.browse")}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 12h14m-6-6 6 6-6 6" /></svg></Link>
      </Card>
    </nav>
  </div>;
}
