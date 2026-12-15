import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/brand";
import { CheckoutForm } from "@/features/stripe-checkout/CheckoutForm";

export default async function StripeExamplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Stripe" });
  const common = await getTranslations({ locale, namespace: "Common" });
  return (
    <div className="grid gap-6 pt-6">
      <h1>{t("title")}</h1>
      <div>
        <Badge tone="warning">{common("testModeOnly")}</Badge>
      </div>
      <p className="oc-lead m-0">{t("lead")}</p>
      <CheckoutForm locale={locale} labels={{ amount: t("amount"), pay: t("pay"), paying: t("paying"), connectionError: t("connectionError") }} />
    </div>
  );
}
