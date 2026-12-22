import { randomUUID } from "node:crypto";
import { decodeSchedule, manualProposals, proposalCollectionActive } from "@/lib/round-timing";
import { calculateResults, validConfiguration } from "./logic";
import { decodeBallot, decodeResults, decodeRound } from "./decode";
import type { RoundAction, RoundConfiguration, VotingProject, VotingRound } from "./provider";
import { createVotingAdminStore, VotingServerError } from "./server-rest";
import { demoProposals } from "./demo-proposals";
import { deleteCompletedRound } from "./delete-round";
import { deleteEmptyDraftRound } from "./delete-empty-round";
import { onlineTesting } from "@/lib/config/environment";

type Store = ReturnType<typeof createVotingAdminStore>;
function requireId(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw new VotingServerError("invalid-id");
  return value;
}
export async function manageVotingRound(store: Store, input: unknown, now: number = Date.now(), organiserUid?: string): Promise<string> {
  if (!input || typeof input !== "object") throw new VotingServerError("invalid-request");
  const body = input as { action?: unknown; roundId?: unknown; configuration?: unknown };
  if (!["create", "configure", "open", "close", "count", "publish", "demo-proposals", "delete", "delete-empty"].includes(String(body.action))) throw new VotingServerError("invalid-request");
  const action = body.action as RoundAction;
  if (onlineTesting() && action === "demo-proposals") throw new VotingServerError("developer-feature-disabled", 403);
  const pointer = await store.get("givingVotingSettings/university");
  const configuration = body.configuration as RoundConfiguration | undefined;
  const path = (id: string) => `givingVotingRounds/${id}`;
  if (action === "create") {
    if (!configuration || !validConfiguration(configuration)) throw new VotingServerError("invalid-configuration");
    if (pointer) {
      const previous = await store.get(path(requireId(pointer.data.roundId)));
      if (previous?.data.deletionPending) throw new VotingServerError("round-delete-incomplete", 409);
      if (previous && previous.data.status !== "published") throw new VotingServerError("finish-current-round", 409);
    }
    const scheduleRecord = await store.get("givingRoundSchedules/university");
    const schedule = decodeSchedule(scheduleRecord?.data);
    const source = await store.get("givingRounds/university");
    const budgetCents = source?.data.budgetCents;
    if (!Number.isSafeInteger(budgetCents) || (budgetCents as number) < 0) throw new VotingServerError("invalid-budget");
    const id = randomUUID();
    const audience = configuration.audience ?? "university";
    const proposalSource = audience === "public" ? "organisers" : configuration.proposalSource ?? "students";
    const round: VotingRound = { id, title: configuration.title.trim(), proposalBrief: configuration.proposalBrief?.trim() ?? "", proposalSource, audience, method: configuration.method, status: "draft",
      manualVoting: true, includeLegacyProposals: !pointer && proposalSource === "students",
      opensAt: 1, closesAt: 253402300799999,
      budgetCents: budgetCents as number, projectIds: [], projects: [] };
    await store.commit([{ path: path(id), data: { ...round }, version: null }, { path: "givingVotingSettings/university", data: { roundId: id }, version: pointer?.updateTime ?? null },
      { path: "givingRoundSchedules/university", data: { ...manualProposals(schedule, proposalSource === "organisers"), activeRoundId: id,
        roundTitle: round.title, proposalBrief: round.proposalBrief!, proposalSource, includeLegacyProposals: round.includeLegacyProposals! }, version: scheduleRecord?.updateTime ?? null }]);
    return id;
  }
  const id = requireId(body.roundId);
  if (action === "delete-empty") return deleteEmptyDraftRound(store, id, organiserUid);
  if (action === "delete") return deleteCompletedRound(store, id, pointer, organiserUid);
  if (pointer?.data.roundId !== id) throw new VotingServerError("not-current-round", 409);
  const record = await store.get(path(id));
  if (!record) throw new VotingServerError("round-not-found", 404);
  const round = decodeRound(id, record.data);
  if (action === "demo-proposals") {
    if (!organiserUid) throw new VotingServerError("organiser-required", 403);
    if (round.status !== "draft") throw new VotingServerError("method-locked", 409);
    const scheduleRecord = await store.get("givingRoundSchedules/university");
    const schedule = decodeSchedule(scheduleRecord?.data);
    if (!schedule || schedule.activeRoundId !== id || !schedule.submissionsEnabled
      || (schedule.proposalMode !== "manual" && (now < schedule.proposalOpensAt || now >= schedule.proposalClosesAt))) throw new VotingServerError("demo-submissions-closed", 409);
    const candidates = await Promise.all(demoProposals(id, organiserUid).map(async project => ({ ...project, exists: await store.get(`givingProposals/${project.id}`) })));
    const missing = candidates.filter(project => !project.exists);
    if (missing.length) await store.commit([
      { path: path(id), data: { ...round }, version: record.updateTime },
      { path: "givingRoundSchedules/university", data: { ...schedule }, version: scheduleRecord!.updateTime },
      ...missing.map(project => ({ path: `givingProposals/${project.id}`, data: project.data, version: null })),
    ]);
  } else if (action === "configure") {
    if (round.status !== "draft") throw new VotingServerError("method-locked", 409);
    if (!configuration || !validConfiguration(configuration)) throw new VotingServerError("invalid-configuration");
    if (configuration.audience !== undefined && configuration.audience !== (round.audience ?? "university")) throw new VotingServerError("audience-locked", 409);
    if (configuration.proposalSource !== undefined && configuration.proposalSource !== (round.proposalSource ?? "students")) throw new VotingServerError("proposal-source-locked", 409);
    const schedule = await store.get("givingRoundSchedules/university");
    const title = configuration.title.trim(), proposalBrief = configuration.proposalBrief?.trim() ?? "";
    const priorSchedule = decodeSchedule(schedule?.data);
    await store.commit([{ path: path(id), data: { ...round, title, proposalBrief, manualVoting: true, method: configuration.method }, version: record.updateTime },
      { path: "givingRoundSchedules/university", data: { ...manualProposals(priorSchedule, priorSchedule?.submissionsEnabled ?? false),
        activeRoundId: id, roundTitle: title, proposalBrief, proposalSource: round.proposalSource ?? "students", includeLegacyProposals: round.includeLegacyProposals ?? true }, version: schedule?.updateTime ?? null }]);
  } else if (action === "open") {
    if (round.status !== "draft") throw new VotingServerError("method-locked", 409);
    const scheduleRecord = await store.get("givingRoundSchedules/university");
    const schedule = decodeSchedule(scheduleRecord?.data);
    if (!schedule) throw new VotingServerError("proposals-still-open");
    if (!round.manualVoting && (!schedule.votingOpensAt || !schedule.votingClosesAt || schedule.votingClosesAt <= now)) throw new VotingServerError("voting-dates-required");
    if (proposalCollectionActive(schedule, now)) throw new VotingServerError("proposals-still-open");
    const projects: VotingProject[] = (await store.list("givingProposals")).filter(doc => doc.data.status === "published" && doc.data.roundId === "university"
      && (doc.data.votingRoundId === id || (doc.data.votingRoundId === undefined && (round.includeLegacyProposals ?? true))))
      .map(doc => ({ id: doc.id, title: doc.data.title as string, description: doc.data.description as string, requestedCents: doc.data.requestedCents as number,
        ...(doc.data.image ? { image: doc.data.image as VotingProject["image"] } : {}) })).sort((a, b) => a.id < b.id ? -1 : 1);
    if (projects.length === 0) throw new VotingServerError("no-published-projects");
    const updated = decodeRound(id, { ...round, status: "open", opensAt: round.manualVoting ? now : schedule.votingOpensAt,
      closesAt: round.manualVoting ? 253402300799999 : schedule.votingClosesAt, projects, projectIds: projects.map(project => project.id) });
    await store.commit([{ path: path(id), data: { ...updated }, version: record.updateTime },
      { path: "givingRoundSchedules/university", data: { ...schedule }, version: scheduleRecord!.updateTime }]);
  } else if (action === "close") {
    if (round.status !== "open") throw new VotingServerError("round-not-open", 409);
    await store.commit([{ path: path(id), data: { ...round, status: "closed" }, version: record.updateTime }]);
  } else if (action === "count") {
    if (round.status !== "closed") throw new VotingServerError("close-before-counting", 409);
    const countedPath = `${path(id)}/results/counted`;
    const counted = await store.get(countedPath);
    if (counted) { decodeResults(round, counted.data); return id; }
    const ballots = (await store.list(`${path(id)}/ballots`)).map(doc => decodeBallot(round, doc.data));
    const results = calculateResults(round, ballots);
    await store.commit([{ path: countedPath, data: { ...results }, version: null },
      { path: path(id), data: { ...round }, version: record.updateTime }]);
  } else {
    if (round.status === "published") return id;
    if (round.status !== "closed") throw new VotingServerError("close-before-publishing", 409);
    const counted = await store.get(`${path(id)}/results/counted`);
    if (!counted) throw new VotingServerError("count-before-publishing", 409);
    const results = decodeResults(round, counted.data);
    await store.commit([{ path: `${path(id)}/results/published`, data: { ...results }, version: null },
      { path: path(id), data: { ...round, status: "published" }, version: record.updateTime }]);
  }
  return id;
}
