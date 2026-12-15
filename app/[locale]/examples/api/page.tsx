import { getTranslations } from "next-intl/server";
import { ApiPlayground } from "@/features/sandbox-playground/ApiPlayground";

export default async function ApiExamplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Api" });
  return (
    <div className="grid gap-6 pt-6">
      <h1>{t("title")}</h1>
      <p className="oc-lead m-0">{t("lead")}</p>
      <p className="oc-hint m-0">{t("noKey")}</p>
      <ApiPlayground
        labels={{
          endpoint: t("endpoint"),
          send: t("send"),
          sending: t("sending"),
          request: t("request"),
          response: t("response"),
          simulatedNote: t("simulatedNote"),
          connectionError: t("connectionError"),
        }}
      />
    </div>
  );
}
