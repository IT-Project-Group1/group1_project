"use client";
import { ChevronRight, GraduationCap, MailPlus, ShieldCheck, UsersRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/brand";
import { ACCOUNT_LIMITS } from "@/lib/account/policy";
import styles from "./UserManagementOverview.module.css";

export type OrganiserPanel = "invite" | "accounts";
export function UserManagementOverview({ counts, selected, disabled, onSelect }: {
  counts: { activeOrganisers: number; availableOrganiserSlots: number; students: number };
  selected: OrganiserPanel | null;
  disabled: boolean;
  onSelect: (panel: OrganiserPanel) => void;
}) {
  const t = useTranslations("Lifecycle");
  return <Card flat className={styles.overview}>
    <h1 className={styles.heading}>{t("users")}</h1>
    <div className={styles.statistics}>
      <Card flat className={styles.statistic}>
        <ShieldCheck size={20} aria-hidden="true" />
        <p className={styles.value}>{counts.activeOrganisers} / {ACCOUNT_LIMITS.organiser}</p>
        <div className={styles.caption}><h2>{t("overview.organiserAccounts")}</h2><p>{t("overview.availablePositions", { count: counts.availableOrganiserSlots })}</p></div>
      </Card>
      <Card flat className={styles.statistic}>
        <GraduationCap size={20} aria-hidden="true" />
        <p className={styles.value}>{counts.students}</p>
        <div className={styles.caption}><h2>{t("overview.studentAccounts")}</h2><p>{t("overview.registeredStudents")}</p></div>
      </Card>
    </div>
    <section className={styles.administration} aria-labelledby="organiser-administration-heading">
      <h2 id="organiser-administration-heading">{t("overview.administration")}</h2>
      <button type="button" className={styles.action} disabled={disabled} aria-expanded={selected === "invite"} aria-controls="organiser-administration-panel" onClick={() => onSelect("invite")}>
        <MailPlus size={18} aria-hidden="true" /><span>{t("overview.createInvitation")}</span><ChevronRight size={18} aria-hidden="true" className={styles.chevron} />
      </button>
      <button type="button" className={styles.action} disabled={disabled} aria-expanded={selected === "accounts"} aria-controls="organiser-administration-panel" onClick={() => onSelect("accounts")}>
        <UsersRound size={18} aria-hidden="true" /><span>{t("overview.manageOrganisers")}</span><ChevronRight size={18} aria-hidden="true" className={styles.chevron} />
      </button>
    </section>
  </Card>;
}
