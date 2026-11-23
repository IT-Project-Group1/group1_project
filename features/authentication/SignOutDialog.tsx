"use client";

import { useEffect, useId, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button, Card } from "@/components/brand";
import styles from "./SignOutDialog.module.css";

export function SignOutDialog({ open, busy, failed, confirm, cancel, name }: {
  open: boolean; busy: boolean; failed: boolean; confirm: () => void; cancel: () => void; name?: string;
}) {
  const t = useTranslations("Account");
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) { element.showModal(); element.querySelector<HTMLButtonElement>("button")?.focus(); }
    else if (!open && element.open) element.close();
  }, [open]);
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby={title} aria-busy={busy} onCancel={event => { event.preventDefault(); if (!busy) cancel(); }}>
    <Card accent="lavender" className="grid gap-5">
      <h2 id={title} className="break-words">{name ? t("signOutNamedQuestion", { name }) : t("signOutQuestion")}</h2>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={busy} onClick={cancel}>{t("signOutNo")}</Button>
        <Button disabled={busy} onClick={confirm}>{t(busy ? "working" : "signOutYes")}</Button>
      </div>
      {failed && <p role="alert">{t("signOutFailed")}</p>}
    </Card>
  </dialog>;
}
