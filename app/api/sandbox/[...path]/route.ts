import { NextResponse, type NextRequest } from "next/server";
import { getOcApi, OcApiError, type ApiTrace } from "@/lib/oc-api";
import { onlineTesting } from "@/lib/config/environment";

/**
 * Demo proxy: the browser calls this route, this route calls the sandbox API
 * with the group key (which never leaves the server) and returns the request
 * and response it saw, so the example page can show that a real call happened.
 *
 * Only the documented /v1 paths are forwarded.
 */
const ALLOWED = /^v1\/(health|initiatives|ngos|donations|recipients|payout-batches|field-agents|delivery-events|proofs|companies|giving-rounds)(\/[A-Za-z0-9_-]+)?(\/(confirmations|votes))?$/;

async function forward(request: NextRequest, params: Promise<{ path: string[] }>, method: "GET" | "POST") {
  if (onlineTesting()) return NextResponse.json({ error: { code: "not-found" } }, { status: 404 });
  const { path } = await params;
  const joined = path.join("/");
  if (!ALLOWED.test(joined)) {
    return NextResponse.json({ error: { code: "not_allowed", message: `Path /${joined} is not part of the sandbox API.` } }, { status: 404 });
  }

  let trace: ApiTrace | undefined;
  const api = getOcApi((t) => {
    trace = t;
  });

  const query: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  let body: unknown;
  if (method === "POST") {
    try {
      body = await request.json();
    } catch {
      body = {};
    }
  }

  try {
    await api.request(method, `/${joined}`, { query, body, auth: joined !== "v1/health" });
  } catch (err) {
    if (!(err instanceof OcApiError)) {
      // Network failure (DNS, offline, API down): show it instead of a blank 500.
      const message = err instanceof Error ? err.message : String(err);
      return NextResponse.json({ ok: false, trace: null, error: { status: 502, code: "network_error", message } });
    }
    // Still show the trace when the API answered with an error (or we had no key).
    return NextResponse.json({ ok: false, trace: trace ?? null, error: { status: err.status, code: err.code, message: err.message } });
  }
  return NextResponse.json({ ok: true, trace });
}

export async function GET(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, ctx.params, "GET");
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, ctx.params, "POST");
}
