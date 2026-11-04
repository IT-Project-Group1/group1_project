import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { LanguageSwitcher, PageShell } from "@/components/brand";

export const metadata: Metadata = {
  title: "OpenCharities Innsbruck starter",
  description: "Starter for University of Innsbruck student prototypes on top of OpenCharities.",
};

// DM Sans for everything, Playwrite IS for the accent (the "Open" of the wordmark). Loaded from Google Fonts as oc-brand specifies.
const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..700;1,9..40,300..700&family=Playwrite+IS:wght@100..400&display=swap";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Common" });

  return (
    <html lang={locale}>
      <head>
        <link rel="stylesheet" href={FONTS_URL} />
      </head>
      <body>
        <NextIntlClientProvider>
          <PageShell homeLabel={t("home")} footerNote={t("footer")} headerEnd={<LanguageSwitcher />}>
            {children}
          </PageShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
