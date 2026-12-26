import { trustedAccount, verifiedIdentity, AccessError } from "@/lib/backend/admin";
import { bearer, checkOrigin, readJson, errorResponse } from "@/lib/backend/http";
import { rateLimit } from "@/lib/backend/rate-limit";
import { enableRecovery, createInvitation, listAccounts, manageAccount, revokeOwnSessions } from "@/features/account-lifecycle/server";
import { protectedOwners, requireOwner, requireRecent } from "@/features/account-lifecycle/control";
import { accountPreview, beginDeletion, continueDeletion } from "@/features/account-lifecycle/deletion";
import { validDocumentId } from "@/lib/backend/proposal-access";
import { CONFIRM_DELETE } from "@/features/account-lifecycle/policy";
export const runtime = "nodejs";
export const maxDuration = 60;
const json = (value: unknown) => Response.json(value, { headers: { "Cache-Control": "no-store" } });
export async function GET(request: Request) {
  try { return json(await listAccounts(bearer(request))); } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request); const body = await readJson(request);
    // A deletion receipt can resume only its already-authorised job, even after Auth is gone.
    if (body.action === "resume-deletion" && body.receipt) return json(await continueDeletion(validDocumentId(body.jobId), body.receipt));
    const token = bearer(request);
    if (body.action === "revoke-sessions") return json(await revokeOwnSessions(await verifiedIdentity(token)));
    const { identity, profile } = await trustedAccount(token);
    requireRecent(identity); await rateLimit(`lifecycle-${identity.uid}`, 30, 60000);
    if (body.action === "preview-delete") {
      const target = body.uid ? validDocumentId(body.uid) : identity.uid;
      if (target !== identity.uid) await requireOwner(identity);
      return json(await accountPreview(target));
    }
    if (body.action === "delete") {
      const target = body.uid ? validDocumentId(body.uid) : identity.uid;
      if (target === identity.uid) {
        if (body.confirmed !== true) throw new AccessError("confirmation-required");
        return json(await beginDeletion(target, CONFIRM_DELETE, identity.uid));
      }
      if (target !== identity.uid) {
        await requireOwner(identity);
        if ((await protectedOwners()).includes(target)) throw new AccessError("protected-account", 403);
      }
      return json(await beginDeletion(target, body.confirmation, identity.uid, body.recoveryKey));
    }
    if (body.action === "enable-recovery") return json(await enableRecovery(identity));
    if (profile.role !== "organiser") throw new AccessError("organiser-required", 403);
    if (body.action === "invite") return json(await createInvitation(body.email, identity.uid));
    if (body.action === "resume-deletion") { await requireOwner(identity); return json(await continueDeletion(validDocumentId(body.jobId), undefined, true)); }
    return json(await manageAccount(identity, validDocumentId(body.uid), String(body.action)));
  } catch (error) { return errorResponse(error); }
}
