import { getServerEnvironment } from "@/lib/config/server";
import { AccessError } from "./admin";
import { NextResponse } from "next/server";
import { onlineTesting } from "@/lib/config/environment";

export function bearer(request: Request) { const header = request.headers.get("authorization"); return header?.startsWith("Bearer ") ? header.slice(7) : null; }
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !getServerEnvironment().origins.includes(origin)) throw new AccessError("origin-denied", 403);
}
export async function readJson(request: Request, maximum = 16384): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new AccessError("invalid-request");
  if (Number(request.headers.get("content-length") ?? 0) > maximum) throw new AccessError("request-too-large", 413);
  const reader = request.body?.getReader(); let total = 0, text = ""; const decoder = new TextDecoder();
  if (!reader) throw new AccessError("invalid-request");
  for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > maximum) { await reader.cancel(); throw new AccessError("request-too-large", 413); } text += decoder.decode(value, { stream: true }); }
  try { const data: unknown = JSON.parse(text + decoder.decode()); if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(); return data as Record<string, unknown>; } catch { throw new AccessError("invalid-request"); }
}
export function errorResponse(error: unknown) {
  if (!onlineTesting() && !(error instanceof AccessError)) console.warn("Local backend operation failed", { kind: error instanceof Error ? error.name : "unknown", code: error && typeof error === "object" && "code" in error ? error.code : "unknown" });
  return NextResponse.json({ error: { code: error instanceof AccessError ? error.code : "service-unavailable" } }, { status: error instanceof AccessError ? error.status : 503, headers: { "Cache-Control": "no-store" } });
}
