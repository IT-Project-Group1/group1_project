"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Card, Input, buttonClassName } from "@/components/brand";
import { Link } from "@/i18n/routing";
import { validateProfileNames } from "@/lib/account";
import { ProfileSecurity } from "@/features/account-lifecycle/Settings";
import { useAccount } from "./AccountContext";

export function EditNamePage() {
  const t = useTranslations("Account");
  const account = useAccount();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"saved" | "failed" | null>(null);
  const [errors, setErrors] = useState<ReturnType<typeof validateProfileNames>>({});
  const lock = useRef(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget, data = new FormData(form);
    const firstName = data.get("firstName"), lastName = data.get("lastName");
    const input = { firstName: typeof firstName === "string" ? firstName : "", lastName: typeof lastName === "string" ? lastName : "" };
    const found = validateProfileNames(input);
    setErrors(found); setResult(null);
    if (Object.keys(found).length) {
      const field = form.elements.namedItem(Object.keys(found)[0]);
      if (field instanceof HTMLInputElement) field.focus();
      return;
    }
    lock.current = true; setBusy(true);
    try { await account.updateName(input); setResult("saved"); }
    catch { setResult("failed"); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="mx-auto grid w-full max-w-xl gap-6 py-8">
    <h1>{t("editNameTitle")}</h1>
    {account.loading ? <p role="status">{t("loading")}</p> : account.unavailable ? <Card accent="yellow" role="alert">{t("connectionError")}</Card> : account.session ? <>
      <p className="oc-lead m-0">{t("editNameLead")}</p>
      <Card accent="blue">
        <form key={account.session.id} onSubmit={save} noValidate aria-busy={busy} className="grid gap-5" onChange={() => setResult(null)}>
          <Input id="profile-first-name" name="firstName" label={t("firstName")} defaultValue={account.session.firstName} autoComplete="given-name" maxLength={80} required disabled={busy} error={errors.firstName ? t("errors.firstName") : undefined} />
          <Input id="profile-last-name" name="lastName" label={t("lastName")} defaultValue={account.session.lastName} autoComplete="family-name" maxLength={80} required disabled={busy} error={errors.lastName ? t("errors.lastName") : undefined} />
          <div className="flex flex-wrap gap-3"><Button type="submit" disabled={busy}>{t(busy ? "working" : "saveName")}</Button><Link href="/account" className={buttonClassName} data-variant="secondary">{t("backToProfile")}</Link></div>
          {result === "saved" && <p role="status">{t("nameSaved")}</p>}
          {result === "failed" && <p role="alert">{t("nameSaveFailed")}</p>}
        </form>
      </Card>
    </> : <Card accent="blue" className="grid gap-4"><p>{t("signedOut")}</p><Link href="/sign-in" className={buttonClassName}>{t("signIn")}</Link></Card>}
    <ProfileSecurity />
  </div>;
}
