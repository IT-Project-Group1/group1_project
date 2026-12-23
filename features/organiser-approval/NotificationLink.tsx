"use client";
import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAccount } from "@/features/authentication";
import { Link } from "@/i18n/routing";
import { useNotifications } from "./useNotifications";
import styles from "./NotificationLink.module.css";
export function NotificationLink() {
  const account = useAccount(), t = useTranslations("OrganiserApproval"), { unread } = useNotifications();
  if (!account.session || !["organiser", "applicant"].includes(account.session.role)) return null;
  return <Link href="/organiser-requests" className={styles.link} aria-label={t("notificationLabel", { count: unread })}><Bell size={16} aria-hidden="true" />{unread > 0 && <span className={styles.count} aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}</Link>;
}
