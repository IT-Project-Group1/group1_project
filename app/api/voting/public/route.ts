import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { castPublicVote, loadPublicVoting, validBrowserId } from "@/features/student-voting/public-server";
import { createVotingAdminStore, VotingServerError } from "@/features/student-voting/server-rest";

export const runtime = "nodejs";
const cookieName = "oc-public-voter";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
function failure(error: unknown) {
  return NextResponse.json({ error: { code: error instanceof VotingServerError ? error.code : "voting-unavailable" } }, { status: error instanceof VotingServerError ? error.status : 503, headers });
}
export async function GET(request: NextRequest) {
  try {
    const previous = request.cookies.get(cookieName)?.value;
    const browserId = validBrowserId(previous) ? previous : randomUUID();
    const overview = await loadPublicVoting(createVotingAdminStore(), request.nextUrl.searchParams.get("round"), browserId);
    const response = NextResponse.json(overview, { headers });
    if (browserId !== previous) response.cookies.set(cookieName, browserId, { httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:", path: "/api/voting/public", maxAge: 60 * 60 * 24 * 365 });
    return response;
  } catch (error) { return failure(error); }
}
export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    const allowedOrigins = [`${request.nextUrl.protocol}//${request.headers.get("host") ?? request.nextUrl.host}`];
    if (!origin || !allowedOrigins.includes(origin) || request.headers.get("sec-fetch-site") === "cross-site") throw new VotingServerError("invalid-request", 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new VotingServerError("invalid-request");
    if (Number(request.headers.get("content-length") ?? 0) > 16384) throw new VotingServerError("invalid-request", 413);
    const text = await request.text();
    if (text.length > 16384) throw new VotingServerError("invalid-request", 413);
    let input: unknown;
    try { input = JSON.parse(text); } catch { throw new VotingServerError("invalid-request"); }
    const ballot = await castPublicVote(createVotingAdminStore(), input, request.cookies.get(cookieName)?.value);
    return NextResponse.json(ballot, { headers });
  } catch (error) { return failure(error); }
}
