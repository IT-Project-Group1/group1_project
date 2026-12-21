"use client";

import { useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button, Input } from "@/components/brand";
import { allocationBudgetError } from "@/lib/allocation-budget";
import { parseEuros } from "@/lib/euro-cents";

export function AllocationBudgetCheck({ budgetCents }: { budgetCents: number }) {
  const t = useTranslations("Voting.budgetCheck"), format = useFormatter();
  const [notice, setNotice] = useState<"invalid-amount" | "budget-exceeded" | "within-budget" | null>(null);
  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("allocationTotal");
    setNotice(allocationBudgetError([parseEuros(typeof value === "string" ? value : "")], budgetCents) ?? "within-budget");
  }
  return <section className="grid min-w-0 gap-3">
    <h3>{t("title")}</h3>
    <p className="oc-hint m-0">{t("note")}</p>
    <form onSubmit={check} noValidate className="grid min-w-0 gap-3">
      <Input id="allocation-budget-total" name="allocationTotal" label={t("amount")} inputMode="decimal" maxLength={10} required onChange={() => setNotice(null)} />
      <div><Button variant="secondary" type="submit">{t("check")}</Button></div>
      {notice && <p role={notice === "within-budget" ? "status" : "alert"} className="m-0">{t(notice, { limit: format.number(budgetCents / 100, { style: "currency", currency: "EUR" }) })}</p>}
    </form>
  </section>;
}
