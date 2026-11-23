"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { pageLinks } from "./page-links";
import { useAccount } from "@/features/authentication";
import styles from "./HeaderNavigation.module.css";

export function PageNavigation() {
  const t = useTranslations("Navigation");
  const pathname = usePathname();
  const account = useAccount();
  return (
    <nav aria-label={t("pageLinksLabel")} className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {pageLinks(account.session?.role).map(item => (
        <Link key={item.href} href={item.href} className={styles.textLink} aria-current={pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")) ? "page" : undefined}>
          {t(item.key)}
        </Link>
      ))}
    </nav>
  );
}
