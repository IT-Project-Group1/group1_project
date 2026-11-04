import { getTranslations } from "next-intl/server";
import { Badge, Card } from "@/components/brand";
import { getNgoProvider } from "@/features/ngo-directory";
import type { Ngo } from "@/lib/oc-api";

export const dynamic = "force-dynamic";

const TONE: Record<Ngo["kybStatus"], "success" | "warning" | "info"> = {
  approved: "success",
  in_review: "warning",
  submitted: "info",
};

export default async function NgosExamplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Ngos" });
  const provider = getNgoProvider();

  let ngos: Ngo[] = [];
  let failure: string | null = null;
  try {
    ngos = (await provider.list({ limit: 12 })).items;
  } catch (err) {
    failure = err instanceof Error ? err.message : String(err);
  }

  return (
    <div className="grid gap-6 pt-6">
      <h1>{t("title")}</h1>
      <p className="oc-lead m-0">{t("lead")}</p>
      <p className="m-0">
        {t("source")}: <Badge tone="info">{provider.source}</Badge>
      </p>
      {failure ? <Card accent="yellow">{t("error", { message: failure })}</Card> : null}
      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
        {ngos.map((ngo) => (
          <li key={ngo.id}>
            <Card className="grid gap-2">
              <h3>{ngo.name}</h3>
              <p className="oc-muted m-0">
                {t("country")}: {ngo.country}
              </p>
              <div>
                <Badge tone={TONE[ngo.kybStatus]}>{ngo.kybStatus}</Badge>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
