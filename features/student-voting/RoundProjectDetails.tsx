"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { getProposalProvider, type Proposal } from "@/features/project-proposals";
import { scopedRoundProposals } from "./round-navigation";
import type { VotingRound } from "./provider";

export function RoundProjectDetails({ round }: { round: VotingRound }) {
  const t = useTranslations("Voting"), format = useFormatter();
  const [provider] = useState(getProposalProvider);
  const [state, setState] = useState<{ id: string; rows: Proposal[]; failed: boolean }>({ id: "", rows: [], failed: false });
  useEffect(() => {
    if (round.status !== "draft") return;
    return provider.watch(rows => setState({ id: round.id, rows, failed: false }), () => setState({ id: round.id, rows: [], failed: true }));
  }, [provider, round.id, round.status]);
  const projects = round.status === "draft" ? scopedRoundProposals(round, state.id === round.id ? state.rows : []) : round.projects;
  return <section className="grid min-w-0 gap-3">
    <h3>{t("catalogue.projects")}</h3>
    {round.status === "draft" && state.id !== round.id ? <p role="status">{t("loading")}</p> : state.failed && round.status === "draft" ? <p role="alert">{t("emptyRound.proposalsUnavailable")}</p> : projects.length ? <ul className="m-0 grid gap-4 pl-5">{projects.map(project => <li key={project.id} className="min-w-0"><h4 className="break-words">{project.title}</h4><p className="break-words whitespace-pre-wrap">{project.description}</p><p>{t("catalogue.requested", { amount: format.number(project.requestedCents / 100, { style: "currency", currency: "EUR" }) })}</p></li>)}</ul> : <p>{t("catalogue.noProjects")}</p>}
  </section>;
}
