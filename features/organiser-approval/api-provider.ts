"use client";
import { authenticatedRequest } from "@/lib/backend/client";
import { getDemoServices } from "@/lib/firebase/client";
import type { ApprovalOverview, ApprovalProvider } from "./provider";
export function createApprovalProvider(): ApprovalProvider {
  return { load: () => authenticatedRequest<ApprovalOverview>("/api/organisers"), decide: (uid, decision) => authenticatedRequest<void>("/api/organisers", { action: "decide", uid, decision }), markRead: uid => authenticatedRequest<void>("/api/organisers", { action: "mark-read", uid }), async refreshClaims() { await authenticatedRequest("/api/organisers", { action: "refresh-claims" }); await getDemoServices().auth.currentUser?.getIdToken(true); } };
}
