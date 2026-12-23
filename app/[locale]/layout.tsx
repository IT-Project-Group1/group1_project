import "../globals.css";
import { ApplicationFooter } from "@/features/application-footer";
import { AccountProvider } from "@/features/authentication";
import { HeaderControls } from "@/features/application-navigation";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { PageShell } from "@/components/brand";
import { VisualMotion } from "@/components/VisualMotion";
import { onlineTesting } from "@/lib/config/environment";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ApplicationMetadata" });
  return { title: t("title"), description: t("description") };
}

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
  const messages = await getMessages({ locale });

  return (
    <html lang={locale}>
      <head>
        <link rel="stylesheet" href={FONTS_URL} />
      </head>
      <body>
        <NextIntlClientProvider messages={{ Navigation: messages.Navigation, Account: messages.Account, Lifecycle: messages.Lifecycle, Proposals: messages.Proposals, Voting: messages.Voting, ProjectReport: messages.ProjectReport, OrganiserApproval: messages.OrganiserApproval }}>
          <AccountProvider>
          <PageShell homeLabel={t("home")} footerNote={t("footer")} footerContent={<ApplicationFooter locale={locale} />} headerEnd={<HeaderControls />}>
            {onlineTesting() && <p className="oc-hint my-3" role="note">{String((messages.ApplicationMetadata as Record<string, string>).testingIndicator)}</p>}
            <VisualMotion>{children}</VisualMotion>
          </PageShell>
          </AccountProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
