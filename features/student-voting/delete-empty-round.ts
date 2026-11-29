import { decodeRound } from "./decode";
import { VotingServerError, type createVotingAdminStore } from "./server-rest";

/** Query and deletion share one transaction so a racing submission cannot be orphaned. */
export async function deleteEmptyDraftRound(store: ReturnType<typeof createVotingAdminStore>, id: string, organiserUid?: string) {
  if (!organiserUid) throw new VotingServerError("organiser-required", 403);
  return store.transaction(async transaction => {
    const path = `givingVotingRounds/${id}`;
    const record = await transaction.get(path);
    const pointer = await transaction.get("givingVotingSettings/university");
    if (!record) {
      if (pointer?.data.roundId === id) throw new VotingServerError("round-not-found", 404);
      return id;
    }
    const round = decodeRound(id, record.data);
    if (round.status !== "draft" || round.deletionPending || pointer?.data.roundId !== id) throw new VotingServerError("empty-draft-only", 409);
    const schedule = await transaction.get("givingRoundSchedules/university");
    if (schedule?.data.activeRoundId && schedule.data.activeRoundId !== id) throw new VotingServerError("round-changed", 409);
    const proposals = await transaction.list("givingProposals");
    const ballots = await transaction.list(`${path}/ballots`);
    const results = await transaction.list(`${path}/results`);
    const hasProposal = proposals.some(row => row.data.votingRoundId === id
      || (row.data.votingRoundId === undefined && (round.includeLegacyProposals ?? true)));
    if (round.projectIds.length || round.projects.length || hasProposal || ballots.length || results.length) throw new VotingServerError("round-not-empty", 409);
    transaction.erase([path, "givingVotingSettings/university", ...(schedule ? ["givingRoundSchedules/university"] : [])]);
    return id;
  });
}
