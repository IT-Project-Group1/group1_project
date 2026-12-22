import type { Transaction } from "firebase-admin/firestore";
import { getAdminServices, AccessError } from "./admin";
import { decodeSchedule, proposalCollectionActive } from "@/lib/round-timing";
import { canSubmitProposal } from "@/lib/proposal-source";
export function validDocumentId(value: unknown): string { if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw new AccessError("invalid-id"); return value; }
export async function submissionContext(uid: string, tx?: Transaction) {
  const { db } = getAdminServices();
  const read = (path: string) => tx ? tx.get(db.doc(path)) : db.doc(path).get();
  const [profileRow, scheduleRow] = await Promise.all([read(`givingAccounts/${uid}`), read("givingRoundSchedules/university")]);
  const profile = profileRow.data(), schedule = decodeSchedule(scheduleRow.data());
  if (!profile || profile.disabled || profile.claimsPending || !canSubmitProposal(schedule?.proposalSource, profile.role)) throw new AccessError("proposal_membership_required", 403);
  if (!schedule || !schedule.activeRoundId || !schedule.submissionsEnabled || !proposalCollectionActive(schedule, Date.now())) throw new AccessError("proposal_window_required", 409);
  const round = (await read(`givingVotingRounds/${validDocumentId(schedule.activeRoundId)}`)).data();
  if (!round || round.status !== "draft" || round.deletionPending || (schedule.proposalMode !== "manual" && Date.now() < schedule.proposalOpensAt)) throw new AccessError("proposal_window_required", 409);
  return { profile, schedule, round };
}
