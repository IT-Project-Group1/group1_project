import { NextResponse } from "next/server";
import { manageVotingRound } from "@/features/student-voting/server";
import { createVotingAdminStore, VotingServerError } from "@/features/student-voting/server-rest";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 16384) return NextResponse.json({ error: { code: "invalid-request" } }, { status: 413 });
    const store = createVotingAdminStore();
    const authorization = request.headers.get("authorization");
    const organiserUid = await store.organiser(authorization?.startsWith("Bearer ") ? authorization.slice(7) : null);
    const text = await request.text();
    if (text.length > 16384) throw new VotingServerError("invalid-request");
    let input: unknown;
    try { input = JSON.parse(text); } catch { throw new VotingServerError("invalid-request"); }
    const roundId = await manageVotingRound(store, input, Date.now(), organiserUid);
    return NextResponse.json({ roundId }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof VotingServerError) return NextResponse.json({ error: { code: error.code } }, { status: error.status });
    return NextResponse.json({ error: { code: "voting-unavailable" } }, { status: 503 });
  }
}
