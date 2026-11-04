import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { buttonClassName, Card } from "@/components/brand";

export default async function StripeCancelPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Stripe" });
  const common = await getTranslations({ locale, namespace: "Common" });
  return (
    <div className="grid gap-6 pt-6">
      <Card accent="yellow" className="grid max-w-xl gap-3">
        <h1>{t("cancelTitle")}</h1>
        <p className="m-0">{t("cancelText")}</p>
        <div>
          <Link href="/examples/stripe" className={buttonClassName} data-variant="secondary">
            {common("back")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
