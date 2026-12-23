import { verifiedIdentity } from "@/lib/backend/admin";
import { registerAccount } from "@/lib/backend/registration";
import { bearer, checkOrigin, errorResponse, readJson } from "@/lib/backend/http";
import { rateLimit } from "@/lib/backend/rate-limit";
import { registrationErrorFields } from "@/lib/backend/registration-diagnostic";
export const runtime = "nodejs";
export async function POST(request: Request) {
  let operation = "check-origin";
  try {
    checkOrigin(request);
    operation = "verify-identity"; const identity = await verifiedIdentity(bearer(request));
    operation = "rate-limit-transaction"; await rateLimit(`register-${identity.uid}`, 5, 60000);
    operation = "read-request"; const input = await readJson(request);
    const result = await registerAccount(identity, input, Date.now(), stage => { operation = stage; });
    operation = "serialize-response";
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Registration operation failed", { operation, ...registrationErrorFields(error) });
    return errorResponse(error);
  }
}
