import { getTranslations } from "next-intl/server";
import { Badge, Card } from "@/components/brand";
import { PrivyDemo } from "@/features/privy-wallet/PrivyDemo";
import { getPrivyAppId } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function PrivyExamplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Privy" });
  const common = await getTranslations({ locale, namespace: "Common" });
  const appId = getPrivyAppId();

  return (
    <div className="grid gap-6 pt-6">
      <h1>{t("title")}</h1>
      <div>
        <Badge tone="warning">{common("testModeOnly")}</Badge>
      </div>
      <p className="oc-lead m-0">{t("lead")}</p>
      {appId ? (
        <PrivyDemo
          appId={appId}
          labels={{
            login: t("login"),
            logout: t("logout"),
            address: t("address"),
            balance: t("balance"),
            creating: t("creating"),
            faucet: t("faucet"),
          }}
        />
      ) : (
        <Card accent="yellow">{t("disabled")}</Card>
      )}
    </div>
  );
}
