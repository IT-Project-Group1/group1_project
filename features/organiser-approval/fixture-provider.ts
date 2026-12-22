import type { ApprovalProvider, ApprovalOverview } from "./provider";
import { decisionError } from "./logic";
export function createFixtureApprovalProvider(seed: ApprovalOverview, actor: string, activeCount: () => number): ApprovalProvider {
  const state = structuredClone(seed);
  return { load: () => Promise.resolve(structuredClone(state)), decide(uid, decision) { const row = state.requests.find(row => row.uid === uid); if (!row) return Promise.reject(new Error("request-not-found")); const error = decisionError({ actor, applicant: uid, organiser: true, status: row.status, decision, activeCount: activeCount() }); if (error) return Promise.reject(new Error(error)); row.status = decision; state.notifications.forEach(note => { if (note.id === uid) note.status = decision; }); return Promise.resolve(); }, markRead(uid) { state.notifications.forEach(note => { if (note.id === uid) note.read = true; }); return Promise.resolve(); }, refreshClaims: () => Promise.resolve() };
}
