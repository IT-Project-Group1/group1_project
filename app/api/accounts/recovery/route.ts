import { verifiedIdentity } from "@/lib/backend/admin";
import { bearer, checkOrigin, readJson, errorResponse } from "@/lib/backend/http";
import { recoverOrganiser } from "@/lib/backend/owner-recovery";
import { rateLimit } from "@/lib/backend/rate-limit";
import { validDocumentId } from "@/lib/backend/proposal-access";
import { requireRecent } from "@/features/account-lifecycle/control";
export const runtime = "nodejs";
export async function POST(request: Request) { try { checkOrigin(request); const actor = await verifiedIdentity(bearer(request)); requireRecent(actor); await rateLimit(`recovery-${actor.uid}`, 5, 60000); const body = await readJson(request); await recoverOrganiser(actor.uid, validDocumentId(body.uid), body.action); return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }); } catch (error) { return errorResponse(error); } }
