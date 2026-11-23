import { getTranslations } from "next-intl/server";
import { Badge, Card } from "@/components/brand";

export default async function RulesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "RoundRules" });
  return <div className="grid gap-6 py-6"><h1>{t("title")}</h1><div><Badge tone="warning">{t("review")}</Badge></div><p className="oc-lead m-0">{t("lead")}</p><Card accent="blue"><dl className="m-0 grid gap-6">{(["accounts", "projects", "reviewing", "voting", "funding", "privacy", "next"] as const).map(key=><div key={key}><dt className="font-semibold">{t(key+".title")}</dt><dd className="m-0">{t(key+".text")}</dd></div>)}</dl></Card></div>;
}
