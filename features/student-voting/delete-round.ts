import { VotingServerError, type createVotingAdminStore, type StoredDocument } from "./server-rest";
import { decodeRound } from "./decode";
import { onlineReference } from "@/lib/storage/reference";

type Store = ReturnType<typeof createVotingAdminStore>;
interface DeletionPlan { title: string; paths: string[]; images: string[]; }

/** Published rounds are immutable. Persist cleanup intent so interrupted work can be retried. */
export async function deleteCompletedRound(store: Store, id: string, pointer: StoredDocument | null, organiserUid?: string) {
  if (!organiserUid) throw new VotingServerError("organiser-required", 403);
  const roundPath = `givingVotingRounds/${id}`, planPath = `givingRoundDeletions/${id}`;
  const record = await store.get(roundPath);
  let planRecord = await store.get(planPath);
  if (!record && !planRecord) return id;
  if (!planRecord) {
    if (pointer?.data.roundId === id && record?.data.status !== "published") throw new VotingServerError("cannot-delete-current-round", 409);
    if (!record || record.data.status !== "published") throw new VotingServerError("delete-published-round-only", 409);
    const round = decodeRound(id, record.data);
    const [allRounds, proposals, ballots, results] = await Promise.all([
      store.list("givingVotingRounds"), store.list("givingProposals"), store.list(`${roundPath}/ballots`), store.list(`${roundPath}/results`),
    ]);
    const otherRounds = allRounds.filter(row => row.id !== id).map(row => decodeRound(row.id, row.data));
    const shared = new Set(otherRounds.flatMap(row => row.projectIds));
    const current = otherRounds.find(row => row.id === pointer?.data.roundId);
    // Legacy drafts can still select unscoped proposals; preserve those potential references too.
    const legacyMayReuse = current?.status === "draft" && (current.includeLegacyProposals ?? true);
    const owned = proposals.filter(row => !shared.has(row.id) && (row.data.votingRoundId === id
      || (!legacyMayReuse && row.data.votingRoundId === undefined && round.projectIds.includes(row.id))));
    const ids = new Set(owned.map(row => row.id));
    for (const project of round.projects) if (!shared.has(project.id) && !proposals.some(row => row.id === project.id) && !legacyMayReuse) ids.add(project.id);
    const images = new Set<string>();
    for (const item of [...owned.map(row => ({ id: row.id, image: row.data.image })), ...round.projects]) {
      if (!ids.has(item.id) || !item.image || typeof item.image !== "object" || !("path" in item.image)) continue;
      const path = item.image.path;
      if (path === `proposal-images/${item.id}/image.webp` || path === `proposal-images/${item.id}/image.jpg` || onlineReference(path, "image", item.id)) images.add(path as string);
    }
    const supportingFiles = await Promise.all([...ids].map(async proposalId => ({ proposalId, evidence: await store.get(`givingProposalEvidence/${proposalId}`) })));
    for (const { proposalId, evidence } of supportingFiles) {
      const file = evidence?.data.file;
      if (!file || typeof file !== "object" || !("path" in file)) continue;
      if (["pdf", "jpg", "png", "webp"].some(extension => file.path === `proposal-evidence/${proposalId}/attachment.${extension}`) || onlineReference(file.path, "evidence", proposalId)) images.add(file.path as string);
    }
    const plan: DeletionPlan = { title: round.title, images: [...images], paths: [
      ...[...ids].flatMap(proposalId => [`givingProposals/${proposalId}`, `givingProposalImages/${proposalId}`, `givingProposalEvidence/${proposalId}`, `givingEvidenceUploads/${proposalId}`]),
      ...ballots.map(row => `${roundPath}/ballots/${row.id}`), ...results.map(row => `${roundPath}/results/${row.id}`),
    ] };
    await store.commit([
      { path: roundPath, data: { ...record.data, deletionPending: true }, version: record.updateTime },
      { path: planPath, data: { ...plan }, version: null },
      ...(pointer ? [{ path: "givingVotingSettings/university", data: pointer.data, version: pointer.updateTime }] : []),
      ...(current ? [{ path: `givingVotingRounds/${current.id}`, data: allRounds.find(row => row.id === current.id)!.data, version: allRounds.find(row => row.id === current.id)!.updateTime }] : []),
    ]);
    planRecord = await store.get(planPath);
  }
  const plan = planRecord!.data as unknown as DeletionPlan;
  try {
    await store.erase(plan.paths);
    for (const image of plan.images) await store.deleteImage(image);
    const latestPointer = await store.get("givingVotingSettings/university");
    const finalPaths = [roundPath, planPath];
    const versions: Record<string, string> = { [planPath]: planRecord!.updateTime };
    if (latestPointer?.data.roundId === id) {
      finalPaths.push("givingVotingSettings/university");
      versions["givingVotingSettings/university"] = latestPointer.updateTime;
      const schedule = await store.get("givingRoundSchedules/university");
      if (schedule && (!schedule.data.activeRoundId || schedule.data.activeRoundId === id)) {
        finalPaths.push("givingRoundSchedules/university");
        versions["givingRoundSchedules/university"] = schedule.updateTime;
      }
    }
    // Guard the plan so a concurrent retry cannot clear a newly created round's settings.
    await store.erase(finalPaths, versions);
  } catch {
    if (!await store.get(planPath) && !await store.get(roundPath)) return id;
    throw new VotingServerError("round-delete-incomplete", 503);
  }
  return id;
}
