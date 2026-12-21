"use client";

import { useEffect, useState } from "react";
import { getProposalProvider, type Proposal } from "@/features/project-proposals";
import { RoundHistory } from "./RoundHistory";
import { isEmptyDraft } from "./round-navigation";
import type { VotingProvider, VotingRound, VotingRoundReference } from "./provider";

export function RoundRecords({ rounds, round, currentRoundId, provider, changed }: {
  rounds: VotingRoundReference[]; round: VotingRound | null; currentRoundId?: string; provider: VotingProvider; changed: () => void;
}) {
  const [proposals] = useState(getProposalProvider);
  const [state, setState] = useState<{ id: string; rows: Proposal[]; ready: boolean }>({ id: "", rows: [], ready: false });
  useEffect(() => {
    if (round?.status !== "draft" || round.id !== currentRoundId) return;
    const id = round.id;
    return proposals.watch(rows => setState({ id, rows, ready: true }), () => setState({ id, rows: [], ready: false }));
  }, [proposals, round?.id, round?.status, currentRoundId]);
  const emptyDraft = round?.id === currentRoundId && isEmptyDraft(round, state.rows, state.id === round?.id && state.ready);
  return <RoundHistory history={rounds} mode="records" organiser provider={provider} changed={changed} emptyDraftId={emptyDraft ? round?.id : undefined} />;
}
