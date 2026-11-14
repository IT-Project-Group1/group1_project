import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { Badge, Button, buttonClassName, Card, Input } from "@/components/brand";

const EXAMPLES = ["api", "ngos", "stripe", "privy", "firebase"] as const;
const ACCENTS = { api: "lavender", ngos: "mint", stripe: "blue", privy: "yellow", firebase: "lavender" } as const;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Home" });
  const ex = await getTranslations({ locale, namespace: "Examples" });

  return (
    <div className="grid gap-10 pt-6">
      <section className="grid gap-3">
        <p className="oc-eyebrow m-0">{t("eyebrow")}</p>
        <h1>{t("title")}</h1>
        <p className="oc-lead m-0">{t("lead")}</p>
      </section>

      <section className="grid gap-4">
        <Card accent="mint" className="grid gap-3">
          <h2>{t("givingTitle")}</h2>
          <p className="m-0">{t("givingText")}</p>
          <div><Link href="/giving" className={buttonClassName}>{t("givingOpen")}</Link></div>
        </Card>
      </section>

      <section className="grid gap-4">
        <h2>{t("examplesTitle")}</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {EXAMPLES.map((key) => (
            <Card key={key} accent={ACCENTS[key]} className="grid content-start gap-3">
              <h3>{ex(`${key}.title`)}</h3>
              <p className="m-0">{ex(`${key}.text`)}</p>
              <div>
                <Link href={`/examples/${key}`} className={buttonClassName} data-variant="secondary">
                  {t("open")}
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid gap-4">
        <h2>{t("componentsTitle")}</h2>
        <Card className="grid gap-5">
          <div className="flex flex-wrap gap-4">
            <Button>{t("buttonPrimary")}</Button>
            <Button variant="secondary">{t("buttonSecondary")}</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>{t("badgeNeutral")}</Badge>
            <Badge tone="success">{t("badgeSuccess")}</Badge>
            <Badge tone="warning">{t("badgeWarning")}</Badge>
            <Badge tone="risk">{t("badgeRisk")}</Badge>
          </div>
          <div className="max-w-sm">
            <Input id="demo-group" label={t("inputLabel")} hint={t("inputHint")} />
          </div>
          <Card flat accent="mint">
            {t("cardText")}
          </Card>
        </Card>
      </section>
    </div>
  );
}
