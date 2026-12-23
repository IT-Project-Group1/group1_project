import { NextResponse } from "next/server";
import { onlineTesting } from "@/lib/config/environment";
import { AccessError, trustedAccount } from "@/lib/backend/admin";
import { bearer, checkOrigin, readJson, errorResponse } from "@/lib/backend/http";
import { rateLimit } from "@/lib/backend/rate-limit";
import { loadOnlineVoting, castOnlineVote } from "@/features/student-voting/online-server";
export const runtime = "nodejs";
export async function GET(request: Request) { try { if (!onlineTesting()) throw new AccessError("not-found", 404); return NextResponse.json(await loadOnlineVoting(bearer(request), new URL(request.url).searchParams.get("round")), { headers: { "Cache-Control": "private, no-store" } }); } catch (error) { return errorResponse(error); } }
// Account ballots use the same verified backend in both modes; direct emulator
// writes cannot enforce deletion/re-registration history across identities.
export async function POST(request: Request) { try { checkOrigin(request); const token = bearer(request), account = await trustedAccount(token); await rateLimit(`vote-${account.identity.uid}`, 10, 60_000); return NextResponse.json(await castOnlineVote(token, await readJson(request)), { headers: { "Cache-Control": "no-store" } }); } catch (error) { return errorResponse(error); } }
