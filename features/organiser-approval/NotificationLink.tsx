"use client";
import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAccount } from "@/features/authentication";
import { Link } from "@/i18n/routing";
import { Badge, buttonClassName } from "@/components/brand";
import { useNotifications } from "./useNotifications";
export function NotificationLink() {
  const account = useAccount(), t = useTranslations("OrganiserApproval"), { unread } = useNotifications();
  if (!account.session || !["organiser", "applicant"].includes(account.session.role)) return null;
  return <Link href="/organiser-requests" className={buttonClassName} data-variant="secondary" aria-label={t("notificationLabel", { count: unread })}><Bell size={18} aria-hidden="true" />{unread > 0 && <Badge>{unread}</Badge>}</Link>;
}
