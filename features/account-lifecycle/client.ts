"use client";
import { EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { getDemoServices } from "@/lib/firebase/client";
import { recentAuthentication } from "./policy";
export async function authenticationIsRecent() {
  const user = getDemoServices().auth.currentUser;
  if (!user) throw new Error("sign-in-required");
  return recentAuthentication((await user.getIdTokenResult()).claims.auth_time);
}
export async function freshAuthentication(password: string) {
  const user = getDemoServices().auth.currentUser;
  if (!user?.email) throw new Error("sign-in-required");
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
}
export async function lifecycleRequest<T>(body?: Record<string, unknown>, bootstrap = false): Promise<T> {
  const user = getDemoServices().auth.currentUser;
  const receiptOnly = body?.action === "resume-deletion" && !!body.receipt;
  const token = !bootstrap && !receiptOnly && user ? await user.getIdToken() : "";
  const response = await fetch(`/api/accounts/${bootstrap ? "bootstrap" : "lifecycle"}`, { method: body ? "POST" : "GET", headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), cache: "no-store" });
  const result = await response.json() as { error?: { code: string } };
  if (!response.ok) throw new Error(result.error?.code ?? "service-unavailable");
  return result as T;
}
export interface DeletionReceipt { jobId: string; receipt: string; }
export async function finishDeletion(receipt: DeletionReceipt) {
  for (let step = 0; step < 8; step++) {
    const result = await lifecycleRequest<{ complete: boolean }>({ action: "resume-deletion", ...receipt });
    if (result.complete) return;
  }
  throw new Error("retry-required");
}
