import { getTranslations } from "next-intl/server";
import { EmulatorDemo } from "@/features/firebase-emulator/EmulatorDemo";

export default async function FirebaseExamplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Firebase" });
  return (
    <div className="grid gap-6 pt-6">
      <h1>{t("title")}</h1>
      <p className="oc-lead m-0">{t("lead")}</p>
      <EmulatorDemo
        labels={{
          signIn: t("signIn"),
          write: t("write"),
          read: t("read"),
          status: t("status"),
          notes: t("notes"),
          signedIn: t("signedIn"),
          written: t("written"),
          readSuccess: t("readSuccess"),
          connectionError: t("connectionError"),
        }}
      />
    </div>
  );
}
