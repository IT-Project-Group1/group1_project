import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { Badge, buttonClassName, Card } from "@/components/brand";

export default async function StripeSuccessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Stripe" });
  const common = await getTranslations({ locale, namespace: "Common" });
  return (
    <div className="grid gap-6 pt-6">
      <Card accent="mint" className="grid max-w-xl gap-3">
        <div>
          <Badge tone="success">{common("testModeOnly")}</Badge>
        </div>
        <h1>{t("successTitle")}</h1>
        <p className="m-0">{t("successText")}</p>
        <div>
          <Link href="/" className={buttonClassName} data-variant="secondary">
            {common("back")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
