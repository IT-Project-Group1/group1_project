"use client";

import { Suspense, useCallback, useState } from "react";
import { LanguageSwitcher, buttonClassName } from "@/components/brand";
import { Link, usePathname } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { useAccount } from "@/features/authentication";
import { ApplicationNavigation } from "./ApplicationNavigation";
import { ProfileNavigation } from "./ProfileNavigation";
import { PageNavigation } from "./PageNavigation";
import { NotificationLink } from "@/features/organiser-approval";

type MenuName = "navigation" | "profile" | "language";

export function HeaderControls() {
  const pathname = usePathname();
  const t = useTranslations("Navigation");
  const { session, loading } = useAccount();
  const [selection, setSelection] = useState<{ menu: MenuName; path: string } | null>(null);
  const active = selection?.path === pathname ? selection.menu : null;
  const close = useCallback(() => setSelection(null), []);
  const toggle = (menu: MenuName) => setSelection(active === menu ? null : { menu, path: pathname });
  return <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-1">
    <div className="hidden lg:block"><PageNavigation /></div>
    <NotificationLink />
    <Suspense fallback={null}><LanguageSwitcher open={active === "language"} toggle={() => toggle("language")} close={close} /></Suspense>
    {!loading && !session && <div className="hidden items-center gap-3 lg:flex">
      <Link href="/sign-in" className={buttonClassName} data-variant="secondary">{t("signIn")}</Link>
    </div>}
    <div className="relative flex items-center">
      {!loading && session && <ProfileNavigation open={active === "profile"} toggle={() => toggle("profile")} close={close} />}
      <div className="lg:hidden"><ApplicationNavigation open={active === "navigation"} toggle={() => toggle("navigation")} close={close} /></div>
    </div>
  </div>;
}
