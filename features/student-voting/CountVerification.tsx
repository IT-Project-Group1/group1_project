"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/brand";
import type { VotingResults } from "./provider";
import { verifyCount } from "./count-verification";
import { useAccount } from "@/features/authentication";
import { AllocationBudgetCheck } from "./AllocationBudgetCheck";

export function CountVerification({ results, review }: { results: VotingResults; review: boolean }) {
  const t = useTranslations("Voting.verification"), format = useFormatter();
  const account = useAccount();
  const totals = verifyCount(results);
  const money = (value: number) => format.number(value / 100, { style: "currency", currency: "EUR" });
  return <details open={review} className="min-w-0">
    <summary className="min-h-11 cursor-pointer py-3 font-semibold">{t("title")}</summary>
    <div className="grid min-w-0 gap-4 py-3">
      <div><Badge tone={totals.matches ? "success" : "risk"}>{t(totals.matches ? "matched" : "mismatch")}</Badge></div>
      <p className="oc-hint m-0">{t("note")}</p>
      <dl className="m-0 grid gap-3 sm:grid-cols-2">
        {[["ballots", format.number(results.ballotCount)], ["points", format.number(results.totalPoints)], ["allocated", money(totals.allocatedCents)], ["remaining", money(results.unallocatedCents)]].map(([label, value]) => <div key={label}><dt className="oc-muted">{t(label)}</dt><dd className="m-0 break-words font-semibold">{value}</dd></div>)}
      </dl>
      <div className="min-w-0 overflow-x-auto"><table className="w-full text-left">
        <caption className="sr-only">{t("projects")}</caption>
        <thead><tr><th scope="col" className="p-2">{t("project")}</th><th scope="col" className="p-2">{t("score")}</th><th scope="col" className="p-2">{t("funding")}</th></tr></thead>
        <tbody>{results.rows.map(row => <tr key={row.projectId}><th scope="row" className="max-w-64 break-words p-2 font-normal">{row.title}</th><td className="p-2">{format.number(row.points)}</td><td className="whitespace-nowrap p-2">{money(row.fundingCents)}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row" className="p-2">{t("total")}</th><td className="p-2 font-semibold">{format.number(totals.projectPoints)}</td><td className="whitespace-nowrap p-2 font-semibold">{money(totals.allocatedCents)}</td></tr></tfoot>
      </table></div>
      <p className="m-0 break-words">{t("reconciliation", { allocated: money(totals.allocatedCents), remaining: money(results.unallocatedCents), budget: money(results.budgetCents) })}</p>
      {!totals.matches && <p role="alert">{t("mismatchNote")}</p>}
      {account.session?.role === "organiser" && <AllocationBudgetCheck budgetCents={results.budgetCents} />}
    </div>
  </details>;
}
