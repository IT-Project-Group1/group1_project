import { FieldValue } from "firebase-admin/firestore";
import { AccessError, getAdminServices, trustedAccount } from "@/lib/backend/admin";
import { validDocumentId } from "@/lib/backend/proposal-access";
import { decodeBallot, decodeRound, decodeResults } from "./decode";
import { validChoices, votingState } from "./logic";
import { roundReferences } from "./round-navigation";
import type { VotingOverview } from "./provider";

export async function loadOnlineVoting(token: string | null, requested?: string | null): Promise<VotingOverview> {
  const account = token ? await trustedAccount(token) : null, organiser = account?.profile.role === "organiser";
  const { db } = getAdminServices();
  const source = db.collection(organiser ? "givingVotingRounds" : "givingPublicRounds");
  const catalogue = await source.limit(250).get(), settings = await db.doc("givingVotingSettings/university").get();
  const currentRoundId = settings.data()?.roundId as string | undefined;
  const decoded = catalogue.docs.map(row => decodeRound(row.id, row.data()));
  const rounds = roundReferences(decoded, organiser, currentRoundId), history = rounds.filter(row => row.status === "published").map(({ id, title, deletionPending }) => ({ id, title, ...(deletionPending ? { deletionPending } : {}) }));
  const roundId = requested ? validDocumentId(requested) : currentRoundId;
  if (!roundId) return { round: null, ballot: null, results: null, countedResults: null, history, rounds };
  const row = await db.doc(`${organiser ? "givingVotingRounds" : "givingPublicRounds"}/${roundId}`).get();
  if (!row.exists || row.data()!.deletionPending) return { round: null, ballot: null, results: null, history, rounds, currentRoundId };
  const round = decodeRound(row.id, row.data()!);
  const ballotRow = account?.profile.role === "participant" ? await db.doc(`givingVotingRounds/${round.id}/ballots/${account.identity.uid}`).get() : null;
  const ballot = ballotRow?.exists ? decodeBallot(round, ballotRow.data()!) : null;
  const resultRow = round.status === "published" ? await db.doc(`givingVotingRounds/${round.id}/results/published`).get() : null;
  const counted = organiser && round.status === "closed" ? await db.doc(`givingVotingRounds/${round.id}/results/counted`).get() : null;
  return { round, ballot, results: resultRow?.exists ? decodeResults(round, resultRow.data()!) : null, countedResults: counted?.exists ? decodeResults(round, counted.data()!) : null, history, rounds, currentRoundId };
}
export async function castOnlineVote(token: string | null, body: Record<string, unknown>) {
  const account = await trustedAccount(token);
  if (account.profile.role !== "participant") throw new AccessError("student-required", 403);
  const id = validDocumentId(body.roundId), { db } = getAdminServices(), ref = db.doc(`givingVotingRounds/${id}/ballots/${account.identity.uid}`);
  const castAt = Date.now();
  await db.runTransaction(async tx => {
    const [roundRow, existing, profile] = await Promise.all([tx.get(db.doc(`givingVotingRounds/${id}`)), tx.get(ref), tx.get(db.doc(`givingAccounts/${account.identity.uid}`))]);
    if (!profile.exists || profile.data()!.role !== "participant" || profile.data()!.disabled || profile.data()!.claimsPending) throw new AccessError("student-required", 403);
    if (existing.exists) throw new AccessError("already-voted", 409);
    if (!roundRow.exists) throw new AccessError("round-not-found", 404);
    const round = decodeRound(id, roundRow.data()!);
    if (round.audience === "public") throw new AccessError("public-voting-required", 409);
    if (votingState(round, castAt) !== "open" || round.deletionPending) throw new AccessError("voting-not-open", 409);
    if (!Array.isArray(body.choices) || !validChoices(round.method, round.projectIds, body.choices)) throw new AccessError("invalid-ballot");
    tx.create(ref, { choices: body.choices, castAt: FieldValue.serverTimestamp() });
  });
  return { choices: body.choices as string[], castAt };
}
