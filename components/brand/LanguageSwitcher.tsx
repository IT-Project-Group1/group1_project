"use client";

import { useEffect, useId, useRef } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter, routing } from "@/i18n/routing";
import styles from "./LanguageSwitcher.module.css";

const languages = {
  en: { code: "EN", flag: "/images/flags/gb.svg" },
  nl: { code: "NL", flag: "/images/flags/nl.svg" },
  "de-AT": { code: "DE", flag: "/images/flags/at.svg" },
} as const;

export function LanguageSwitcher({ open, toggle, close }: { open: boolean; toggle: () => void; close: () => void }) {
  const current = useLocale() as keyof typeof languages;
  const t = useTranslations("Navigation");
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const router = useRouter();
  const root = useRef<HTMLDetailsElement>(null);
  const menuId = useId();
  const selected = languages[current];
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    }
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close(); root.current?.querySelector<HTMLElement>("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", keyboard);
    };
  }, [open, close]);
  const href = `${pathname}${query ? `?${query}` : ""}`;
  return <details ref={root} open={open} className={styles.root}>
    <summary className={styles.trigger} aria-label={`${t("languageLabel")}: ${t(`languageNames.${current}`)}`} aria-expanded={open} aria-controls={menuId} onClick={event => { event.preventDefault(); toggle(); }}>
      <Image src={selected.flag} alt="" width={16} height={11} unoptimized />
      <span>{selected.code}</span>
    </summary>
    {open && <nav id={menuId} aria-label={t("languageLabel")} className={styles.dropdown}>
        {routing.locales.map(locale => <Link key={locale} href={href} locale={locale} hrefLang={locale} lang={locale} title={t(`languageNames.${locale}`)} className={styles.languageLink} aria-current={locale === current ? "true" : undefined} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
          event.preventDefault(); close();
          router.replace(`${href}${window.location.hash}`, { locale, scroll: false });
        }}>
          <Image src={languages[locale].flag} alt="" width={18} height={12} unoptimized />
          <span className={styles.code}>{languages[locale].code}</span>
          <span className="sr-only">{t(`languageNames.${locale}`)}</span>
          <span className={styles.mark} aria-hidden="true">{locale === current && <Check size={12} />}</span>
        </Link>)}
    </nav>}
  </details>;
}
