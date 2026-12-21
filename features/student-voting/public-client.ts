import type { Ballot, PublicVotingOverview } from "./provider";
import { VotingError } from "./logic";

/** Local application endpoint, separate from the stateless OpenCharities sandbox API. */
export async function publicVotingRequest<T>(roundId: string, choices?: string[], fetchImpl: typeof fetch = fetch): Promise<T> {
  const response = await fetchImpl(`/api/voting/public${choices === undefined ? `?round=${encodeURIComponent(roundId)}` : ""}`, {
    method: choices === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(15000),
    ...(choices === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roundId, choices }) }),
  });
  const data = await response.json() as T & { error?: { code?: string } };
  if (!response.ok) throw new VotingError(data.error?.code ?? "voting-unavailable");
  return data;
}
export const loadPublicVoting = (roundId: string) => publicVotingRequest<PublicVotingOverview>(roundId);
export const castPublicVote = (roundId: string, choices: string[]) => publicVotingRequest<Ballot>(roundId, choices);
