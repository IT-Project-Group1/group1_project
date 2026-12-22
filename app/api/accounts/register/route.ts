import { verifiedIdentity } from "@/lib/backend/admin";
import { registerAccount } from "@/lib/backend/registration";
import { bearer, checkOrigin, errorResponse, readJson } from "@/lib/backend/http";
import { rateLimit } from "@/lib/backend/rate-limit";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try { checkOrigin(request); const identity = await verifiedIdentity(bearer(request)); await rateLimit(`register-${identity.uid}`, 5, 60000); const result = await registerAccount(identity, await readJson(request)); return Response.json(result, { headers: { "Cache-Control": "no-store" } }); } catch (error) { return errorResponse(error); }
}
