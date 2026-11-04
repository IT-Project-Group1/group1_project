"use client";

import { useLocale } from "next-intl";
import { Link, usePathname, routing } from "@/i18n/routing";

export function LanguageSwitcher() {
  const current = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label="Language" className="flex gap-2">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          className="oc-badge"
          aria-current={locale === current ? "true" : undefined}
          data-tone={locale === current ? "info" : "neutral"}
          style={{ textDecoration: "none", minHeight: 44, display: "inline-flex" }}
        >
          {locale.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
