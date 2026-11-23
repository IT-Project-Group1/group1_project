"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, routing } from "@/i18n/routing";
import styles from "./LanguageSwitcher.module.css";

export function LanguageSwitcher() {
  const current = useLocale();
  const t = useTranslations("Navigation");
  const pathname = usePathname();
  return (
    <nav aria-label={t("languageLabel")} className="flex gap-1">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          className={styles.languageLink}
          aria-current={locale === current ? "true" : undefined}
        >
          <span className={styles.label}>{locale.toUpperCase()}</span>
        </Link>
      ))}
    </nav>
  );
}
