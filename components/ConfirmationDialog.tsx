"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button, Card } from "@/components/brand";
import styles from "./ConfirmationDialog.module.css";

export function ConfirmationDialog({ open, title, description, confirmLabel, cancelLabel, busy, confirm, cancel, children }: {
  open: boolean; title: string; description: string; confirmLabel: string; cancelLabel: string; busy: boolean;
  confirm: () => void; cancel: () => void; children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null), titleId = useId(), descriptionId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) { element.showModal(); element.querySelector<HTMLButtonElement>("button")?.focus(); }
    else if (!open && element.open) element.close();
  }, [open]);
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} aria-describedby={descriptionId} aria-busy={busy} onCancel={event => { event.preventDefault(); if (!busy) cancel(); }}>
    <Card accent="lavender" className="grid gap-4"><h2 id={titleId}>{title}</h2><p id={descriptionId} className="m-0">{description}</p>{children}
      <div className="flex flex-wrap gap-3"><Button variant="secondary" disabled={busy} onClick={cancel}>{cancelLabel}</Button><Button disabled={busy} onClick={confirm}>{confirmLabel}</Button></div>
    </Card>
  </dialog>;
}
