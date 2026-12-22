"use client";
import { getDemoServices } from "@/lib/firebase/client";
export async function authenticatedRequest<T>(path: string, body?: unknown): Promise<T> {
  const { auth } = getDemoServices(); await auth.authStateReady(); const user = auth.currentUser;
  const response = await fetch(path, { method: body === undefined ? "GET" : "POST", cache: "no-store", headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(user ? { Authorization: `Bearer ${await user.getIdToken()}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  if (!response.ok) { const result = await response.json() as { error?: { code?: string } }; throw Object.assign(new Error("Request failed"), { code: result.error?.code ?? "service-unavailable" }); }
  return response.json() as Promise<T>;
}
