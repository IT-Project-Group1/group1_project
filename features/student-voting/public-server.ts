import { decodeBallot, decodeResults, decodeRound } from "./decode";
import { validChoices, votingState } from "./logic";
import type { PublicVotingOverview, VotingRound } from "./provider";
import { VotingServerError, type createVotingAdminStore } from "./server-rest";
import { onlineReference } from "@/lib/storage/reference";

type Store = Pick<ReturnType<typeof createVotingAdminStore>, "get" | "commit">;
export function validBrowserId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
}
async function publicRound(store: Store, id: unknown) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new VotingServerError("invalid-id");
  const record = await store.get(`givingVotingRounds/${id}`);
  if (!record || record.data.deletionPending) throw new VotingServerError("round-not-found", 404);
  const round = decodeRound(id, record.data);
  if (round.audience !== "public") throw new VotingServerError("public-round-required", 403);
  return { record, round };
}
function ballotPath(id: string, browserId: string) { return `givingVotingRounds/${id}/ballots/public_${browserId}`; }
function publicFields(round: VotingRound): VotingRound {
  return { id: round.id, title: round.title, proposalBrief: round.proposalBrief ?? "", audience: "public", proposalSource: "organisers",
    method: round.method, status: round.status, manualVoting: round.manualVoting, opensAt: round.opensAt, closesAt: round.closesAt,
    budgetCents: round.budgetCents, projectIds: round.projectIds, projects: round.projects };
}
export async function loadPublicVoting(store: Store, roundId: unknown, browserId: string): Promise<PublicVotingOverview> {
  if (!validBrowserId(browserId)) throw new VotingServerError("browser-session-required", 403);
  const { round } = await publicRound(store, roundId);
  const ballot = await store.get(ballotPath(round.id, browserId));
  const result = round.status === "published" ? await store.get(`givingVotingRounds/${round.id}/results/published`) : null;
  if (round.status === "published" && !result) throw new VotingServerError("voting-unavailable", 503);
  return { round: publicFields(round), ballot: ballot ? decodeBallot(round, ballot.data) : null, results: result ? decodeResults(round, result.data) : null };
}
export async function castPublicVote(store: Store, input: unknown, browserId: unknown, now = Date.now(), attempt = 0): Promise<{ choices: string[]; castAt: number }> {
  if (!validBrowserId(browserId)) throw new VotingServerError("browser-session-required", 403);
  if (!input || typeof input !== "object") throw new VotingServerError("invalid-request");
  const body = input as { roundId?: unknown; choices?: unknown };
  const { record, round } = await publicRound(store, body.roundId);
  const path = ballotPath(round.id, browserId);
  if (await store.get(path)) throw new VotingServerError("already-voted", 409);
  if (votingState(round, now) !== "open") throw new VotingServerError("voting-not-open", 409);
  if (!validChoices(round.method, round.projectIds, body.choices)) throw new VotingServerError("invalid-ballot");
  const ballot = { choices: [...body.choices], castAt: now };
  // Both preconditions are atomic: a concurrent close or repeat request cannot slip through.
  try {
    await store.commit([{ path: `givingVotingRounds/${round.id}`, data: record.data, version: record.updateTime }, { path, data: ballot, version: null }]);
  } catch (error) {
    if (error instanceof VotingServerError && error.code === "round-changed") {
      if (await store.get(path)) throw new VotingServerError("already-voted", 409);
      if (attempt < 2) return castPublicVote(store, input, browserId, now, attempt + 1);
    }
    throw error;
  }
  return ballot;
}
export async function publicProjectImage(store: Store, roundId: unknown, projectId: unknown) {
  const { round } = await publicRound(store, roundId);
  const image = round.projects.find(project => project.id === projectId)?.image;
  if (!image || typeof projectId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(projectId)
    || (![`proposal-images/${projectId}/image.webp`, `proposal-images/${projectId}/image.jpg`].includes(image.path) && !onlineReference(image.path, "image", projectId))) throw new VotingServerError("image-not-found", 404);
  return image.path;
}
