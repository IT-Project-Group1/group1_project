"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Card, Input, buttonClassName } from "@/components/brand";
import { Link, useRouter } from "@/i18n/routing";
import { validateRegistration, validateSignIn } from "@/lib/account";
import { useAccount } from "./AccountContext";
import { accountDestination, validReturnRound } from "@/lib/account/destination";

function field(data: FormData, key: string) { const value = data.get(key); return typeof value === "string" ? value : ""; }

export function AccountForm({ mode, requestedRole, returnRound }: { mode: "sign-in" | "sign-up"; requestedRole?: "organiser" | "participant"; returnRound?: string }) {
  const t = useTranslations("Account");
  const account = useAccount();
  const router = useRouter();
  const register = mode === "sign-up";
  const votingRound = validReturnRound(returnRound);
  const roundQuery = votingRound ? { round: votingRound } : {};
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<"firstName" | "lastName" | "email" | "password" | "confirm" | "consent", boolean>>>({});
  const lock = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = { firstName: field(data, "firstName"), lastName: field(data, "lastName"), email: field(data, "email"), password: field(data, "password"), consent: data.get("consent") === "on", setupInvitation: field(data, "setupInvitation") };
    const found: typeof errors = register ? validateRegistration(input, requestedRole) : validateSignIn(input.email, input.password, requestedRole);
    if (register && input.password !== field(data, "confirm")) found.confirm = true;
    setErrors(found); setError(null);
    if (Object.keys(found).length) {
      const element = form.elements.namedItem(Object.keys(found)[0]);
      if (element instanceof HTMLInputElement) element.focus();
      return;
    }
    lock.current = true; setBusy(true);
    try {
      const session = register ? await account.signUp(input) : await account.signIn(input.email, input.password, requestedRole);
      router.replace(accountDestination(session.role, votingRound));
    } catch (caught) {
      const code = typeof caught === "object" && caught !== null && "code" in caught ? String(caught.code) : "";
      setError(code === "setup-invitation-required" ? "setupRequired" : code === "account/organiser-limit" ? "organiserLimitReached" : code === "account/email-domain" ? "emailDomainError" : code === "account/profile-incomplete" ? "profileIncomplete" : code === "account/role-mismatch" ? "roleMismatch" : code === "auth/email-already-in-use" ? "emailUsed" : code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found" ? "invalidCredentials" : "connectionError");
    } finally { setBusy(false); lock.current = false; }
  }
  async function switchAccount() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try { await account.signOut(); } catch { setError("connectionError"); }
    finally { lock.current = false; setBusy(false); }
  }
  const differentRole = requestedRole && account.session && account.session.role !== requestedRole && !(requestedRole === "organiser" && account.session.role === "applicant");
  const registrationNavigation = register && <nav aria-label={t("registrationNavigation")} className="flex flex-wrap gap-3">
    <Link href={{ pathname: "/sign-up", query: { role: "organiser", ...roundQuery } }} className={buttonClassName} data-variant={requestedRole === "organiser" ? "primary" : "secondary"} aria-current={requestedRole === "organiser" ? "page" : undefined}>{t("organiserSignUp")}</Link>
    <Link href={{ pathname: "/sign-up", query: { role: "student", ...roundQuery } }} className={buttonClassName} data-variant={requestedRole === "participant" ? "primary" : "secondary"} aria-current={requestedRole === "participant" ? "page" : undefined}>{t("studentSignUp")}</Link>
  </nav>;
  if (register && !requestedRole) return <div className="mx-auto grid w-full max-w-xl gap-6 py-8"><h1>{t("chooseSignUpTitle")}</h1><p className="oc-lead m-0">{t("chooseSignUpLead")}</p>{registrationNavigation}</div>;
  return (
    <div className="mx-auto grid w-full max-w-xl gap-6 py-8">
      {registrationNavigation}
      <h1>{t(register ? requestedRole === "organiser" ? "organiserSignUpTitle" : "studentSignUpTitle" : requestedRole === "organiser" ? "organiserSignInTitle" : requestedRole === "participant" ? "studentSignInTitle" : "signInTitle")}</h1>
      <p className="oc-lead m-0">{t(register ? requestedRole === "organiser" ? "organiserSignUpLead" : "studentSignUpLead" : requestedRole === "organiser" ? "organiserSignInLead" : requestedRole === "participant" ? "studentSignInLead" : "signInLead")}</p>
      {account.session ? <Card accent="mint" className="grid gap-4"><p>{t(differentRole ? "switchAccountRequired" : "alreadySignedIn")}</p>{differentRole && <Button variant="secondary" onClick={() => void switchAccount()} disabled={busy}>{t(busy ? "working" : "switchAccount")}</Button>}<Link href={accountDestination(account.session.role, votingRound)} className={buttonClassName}>{t("continueWork")}</Link>{error && <p role="alert">{t(error)}</p>}</Card> : (
        <Card accent="blue" className="grid gap-4">
          <form onSubmit={submit} noValidate className="grid gap-5" aria-busy={busy}>
            {register && <Input id="account-first-name" name="firstName" label={t("firstName")} autoComplete="given-name" maxLength={80} required disabled={busy || account.loading} error={errors.firstName ? t("errors.firstName") : undefined} />}
            {register && <Input id="account-last-name" name="lastName" label={t("lastName")} autoComplete="family-name" maxLength={80} required disabled={busy || account.loading} error={errors.lastName ? t("errors.lastName") : undefined} />}
            {register && requestedRole === "organiser" && <Input id="setup-invitation" name="setupInvitation" type="password" autoComplete="off" label={t("setupInvitation")} hint={t("setupInvitationHint")} maxLength={160} disabled={busy || account.loading} />}
            <Input id="account-email" name="email" type="email" autoComplete="email" label={t("email")} hint={t(requestedRole === "organiser" ? "organiserEmailHint" : requestedRole === "participant" ? "studentEmailHint" : "emailHint")} required maxLength={254} disabled={busy || account.loading} error={errors.email ? t(requestedRole === "organiser" ? "errors.organiserEmail" : requestedRole === "participant" ? "errors.studentEmail" : "errors.email") : undefined} />
            <Input id="account-password" name="password" type="password" autoComplete={register ? "new-password" : "current-password"} label={t("password")} hint={register ? t("passwordHint") : undefined} required maxLength={128} disabled={busy || account.loading} error={errors.password ? t("errors.password") : undefined} />
            {register && <Input id="account-confirm" name="confirm" type="password" autoComplete="new-password" label={t("confirm")} required disabled={busy || account.loading} error={errors.confirm ? t("errors.confirm") : undefined} />}
            {register && <div className="grid gap-2"><label className="flex min-h-11 items-start gap-3" htmlFor="account-consent"><input id="account-consent" name="consent" type="checkbox" className="mt-1 h-5 w-5 shrink-0" required disabled={busy || account.loading} aria-describedby={errors.consent ? "account-consent-error" : undefined} aria-invalid={errors.consent || undefined} /><span>{t("consent")}</span></label>{errors.consent && <p id="account-consent-error" role="alert">{t("errors.consent")}</p>}</div>}
            <Button type="submit" disabled={busy || account.loading}>{t(busy ? "working" : register ? "signUp" : "signIn")}</Button>
          </form>
          {error && <p role="alert">{t(error)}</p>}
          <p className="m-0">{t(register ? "haveAccount" : "needAccount")} <Link href={{ pathname: register ? "/sign-in" : "/sign-up", query: { ...roundQuery, ...(register && requestedRole ? { role: requestedRole === "participant" ? "student" : "organiser" } : {}) } }}>{t(register ? "signIn" : "signUp")}</Link></p>
        </Card>
      )}
    </div>
  );
}
