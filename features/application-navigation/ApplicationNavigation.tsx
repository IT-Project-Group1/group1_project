"use client";

import { useId, useState } from "react";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { useAccount } from "@/features/authentication";
import { Button, Card, buttonClassName } from "@/components/brand";
import { useHeaderDisclosure } from "./useHeaderDisclosure";
import { pageLinks } from "./page-links";
import styles from "./HeaderNavigation.module.css";

export function ApplicationNavigation({ open, toggle, close }: { open: boolean; toggle: () => void; close: () => void }) {
  const t = useTranslations("Navigation");
  const pathname = usePathname();
  const router = useRouter();
  const account = useAccount();
  const root = useHeaderDisclosure(open, close);
  const menuId = useId();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const items = pageLinks(account.session?.role);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      if (!await account.signOut()) return;
      close();
      router.replace("/");
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  const linkClass = "flex min-h-11 items-center px-2 py-2";
  return (
    <div ref={root} className="shrink-0">
      <button type="button" className={styles.iconButton} aria-label={t(open ? "closeMenu" : "openMenu")} aria-expanded={open} aria-controls={menuId} onClick={() => { toggle(); setFailed(false); }}>
        {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>
      {open && (
        <Card id={menuId} accent="lavender" className="absolute right-0 top-full z-50 mt-3 grid max-h-[70dvh] w-72 max-w-[calc(100vw-2.5rem)] gap-4 overflow-y-auto">
          <nav aria-label={t("label")} className="grid gap-4">
            <div className="grid gap-1">
              <p className="oc-eyebrow m-0">{t("explore")}</p>
              {items.map(item => <Link key={item.href} href={item.href} onClick={close} className={linkClass} aria-current={pathname === item.href ? "page" : undefined}>{t(item.key)}</Link>)}
            </div>
            <div className="grid gap-1">
              <p className="oc-eyebrow m-0">{t("accountSection")}</p>
              {account.loading ? <p role="status">{t("loadingAccount")}</p> : account.session ? (
                <>
                  <Button variant="secondary" onClick={() => void signOut()} disabled={busy}>{t(busy ? "signingOut" : "signOut")}</Button>
                </>
              ) : (
                <>
                  <Link href="/sign-in" className={buttonClassName} data-variant="secondary" onClick={close} aria-current={pathname === "/sign-in" ? "page" : undefined}>{t("signIn")}</Link>
                </>
              )}
            </div>
          </nav>
          {failed && <p role="alert" className="m-0">{t("signOutError")}</p>}
        </Card>
      )}
    </div>
  );
}
