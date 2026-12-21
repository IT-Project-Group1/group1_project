import { collection, doc, getDocFromServer, getDocsFromServer, query, runTransaction, serverTimestamp, where } from "firebase/firestore";
import { getAccountProvider } from "@/lib/account";
import { getDemoServices } from "@/lib/firebase/client";
import { getValidatedUser } from "@/lib/firebase/session";
import { decodeBallot, decodeResults, decodeRound } from "./decode";
import { validChoices, VotingError, votingState } from "./logic";
import type { VotingProvider, VotingResults } from "./provider";
import { loadPublicVoting, castPublicVote } from "./public-client";
import { roundReferences } from "./round-navigation";

function validId(id: string) { if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new VotingError("invalid-id"); return id; }
export function createEmulatorVotingProvider(): VotingProvider {
  const accounts = getAccountProvider();
  return {
    loadPublic: loadPublicVoting,
    castPublic: castPublicVote,
    async load(roundId) {
      const account = await accounts.current();
      const { db } = getDemoServices();
      const source = collection(db, "givingVotingRounds");
      const catalogue = await getDocsFromServer(account?.role === "organiser" ? source : query(source, where("status", "==", "published")));
      const settings = await getDocFromServer(doc(db, "givingVotingSettings", "university"));
      const currentRoundId = settings.data()?.roundId as string | undefined;
      const rounds = roundReferences(catalogue.docs.map(row => decodeRound(row.id, row.data())), account?.role === "organiser", currentRoundId);
      const history = rounds.filter(round => round.status === "published").map(round => ({ id: round.id, title: round.title, ...(round.deletionPending ? { deletionPending: true } : {}) }));
      roundId ??= currentRoundId;
      if (!roundId) return { round: null, ballot: null, results: null, history, rounds, currentRoundId };
      const record = await getDocFromServer(doc(db, "givingVotingRounds", validId(roundId)));
      if (!record.exists()) throw new VotingError("round-not-found");
      const round = decodeRound(record.id, record.data());
      if (round.deletionPending) return { round: null, ballot: null, results: null, history, rounds, currentRoundId };
      let ballot = null;
      if (account?.role === "participant") {
        const row = await getDocFromServer(doc(db, "givingVotingRounds", round.id, "ballots", account.id));
        if (row.exists()) ballot = decodeBallot(round, row.data());
      }
      let results: VotingResults | null = null;
      if (round.status === "published") {
        const row = await getDocFromServer(doc(db, "givingVotingRounds", round.id, "results", "published"));
        if (!row.exists()) throw new Error("missing_voting_results");
        results = decodeResults(round, row.data());
      }
      let countedResults: VotingResults | null = null;
      if (account?.role === "organiser" && round.status === "closed") {
        const row = await getDocFromServer(doc(db, "givingVotingRounds", round.id, "results", "counted"));
        if (row.exists()) countedResults = decodeResults(round, row.data());
      }
      return { round, ballot, results, countedResults, history, rounds, currentRoundId };
    },
    async cast(roundId, choices) {
      const account = await accounts.current();
      if (account?.role !== "participant") throw new VotingError("student-required");
      const { db } = getDemoServices();
      const ballotRef = doc(db, "givingVotingRounds", validId(roundId), "ballots", account.id);
      await runTransaction(db, async transaction => {
        const roundRecord = await transaction.get(doc(db, "givingVotingRounds", roundId));
        const previous = await transaction.get(ballotRef);
        if (previous.exists()) throw new VotingError("already-voted");
        if (!roundRecord.exists()) throw new VotingError("round-not-found");
        const round = decodeRound(roundId, roundRecord.data());
        if (round.audience === "public") throw new VotingError("public-voting-required");
        if (votingState(round, Date.now()) !== "open") throw new VotingError("voting-not-open");
        if (!validChoices(round.method, round.projectIds, choices)) throw new VotingError("invalid-ballot");
        transaction.set(ballotRef, { choices: [...choices], castAt: serverTimestamp() });
      });
      const record = await getDocFromServer(ballotRef);
      const roundRecord = await getDocFromServer(doc(db, "givingVotingRounds", roundId));
      return decodeBallot(decodeRound(roundId, roundRecord.data()!), record.data()!);
    },
    async manage(action, roundId, configuration) {
      if ((await accounts.current())?.role !== "organiser") throw new VotingError("organiser-required");
      const user = await getValidatedUser(getDemoServices().auth);
      if (!user) throw new VotingError("sign-in-required");
      const response = await fetch("/api/voting/rounds", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify({ action, roundId, configuration }) });
      const result = await response.json() as { roundId?: string; error?: { code?: string } };
      if (!response.ok || !result.roundId) throw new VotingError(result.error?.code ?? "voting-unavailable");
      return result.roundId;
    },
  };
}
