import { collection, doc, getDocFromServer, getDocsFromServer, query, where } from "firebase/firestore";
import { authenticatedRequest } from "@/lib/backend/client";
import type { Ballot } from "./provider";
import { getAccountProvider } from "@/lib/account";
import { getDemoServices } from "@/lib/firebase/client";
import { getValidatedUser } from "@/lib/firebase/session";
import { decodeBallot, decodeResults, decodeRound } from "./decode";
import { VotingError } from "./logic";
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
      return authenticatedRequest<Ballot>("/api/online/voting", { roundId: validId(roundId), choices });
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
