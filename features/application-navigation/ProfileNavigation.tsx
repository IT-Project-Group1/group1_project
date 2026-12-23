"use client";

import { useId } from "react";
import { UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { Button, Card } from "@/components/brand";
import { useAccount } from "@/features/authentication";
import { useHeaderDisclosure } from "./useHeaderDisclosure";
import styles from "./HeaderNavigation.module.css";

export function ProfileNavigation({ open, toggle, close }: { open: boolean; toggle: () => void; close: () => void }) {
  const t = useTranslations("Navigation");
  const lifecycle = useTranslations("Lifecycle");
  const menuId = useId();
  const root = useHeaderDisclosure(open, close);
  const account = useAccount();
  const router = useRouter();
  async function leave() {
    if (await account.signOut()) { close(); router.replace("/"); }
  }
  if (!account.session || account.loading) return null;
  return (
    <div ref={root} className="shrink-0">
      <button type="button" className={styles.iconButton} aria-label={t(open ? "closeProfile" : "openProfile")} aria-expanded={open} aria-controls={menuId} onClick={toggle}>
        <UserRound size={20} aria-hidden="true" />
      </button>
      {open && <Card id={menuId} accent="blue" className="absolute right-0 top-full z-50 mt-3 grid max-h-[70dvh] w-72 max-w-[calc(100vw-2.5rem)] gap-3 overflow-y-auto">
        <nav aria-label={t("profileLabel")} className="grid gap-1">
            <p className="oc-eyebrow m-0">{t("accountSection")}</p>
            <p className="m-0 break-words px-2 font-semibold">{account.session.firstName} {account.session.lastName}</p>
            <Link href="/account" className="flex min-h-11 items-center px-2 py-2" onClick={close}>{t("myProfile")}</Link>
            {account.session.role === "organiser" && <Link href="/account/users" className="flex min-h-11 items-center px-2 py-2" onClick={close}>{lifecycle("users")}</Link>}
            <Button variant="secondary" onClick={() => void leave()}>{t("signOut")}</Button>
        </nav>
      </Card>}
    </div>
  );
}
