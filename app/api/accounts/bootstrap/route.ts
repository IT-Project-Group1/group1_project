import { createHash } from "node:crypto";
import { AccessError, getAdminServices } from "@/lib/backend/admin";
import { checkOrigin, readJson, errorResponse } from "@/lib/backend/http";
import { rateLimit } from "@/lib/backend/rate-limit";
import { recoveryControl } from "@/features/account-lifecycle/control";
import { offlineInvitation } from "@/features/account-lifecycle/server";
import { beginReset, continueReset, continueDeletion, resetPreview } from "@/features/account-lifecycle/deletion";
import { validDocumentId } from "@/lib/backend/proposal-access";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    checkOrigin(request); const body = await readJson(request);
    await recoveryControl(body.key);
    // Rate counters contain a digest of the recovery key, never the key itself.
    await rateLimit(`bootstrap-${createHash("sha256").update(String(body.key)).digest("hex")}`, 100, 60000);
    let result: unknown;
    if (body.action === "invite") result = await offlineInvitation(body.key, body.email);
    else if (body.action === "preview") { const { accounts, fingerprint } = await resetPreview(); result = { accounts, fingerprint }; }
    else if (body.action === "reset") result = await beginReset(body.key, body.confirmation, body.fingerprint);
    else if (body.action === "resume") result = await continueReset(body.key, validDocumentId(body.resetId));
    else if (body.action === "resume-deletion") result = await continueDeletion(validDocumentId(body.jobId), undefined, true);
    else if (body.action === "status") {
      const { db } = getAdminServices(), [row, jobs] = await Promise.all([db.doc("givingAccountControl/state").get(), db.collection("givingAccountJobs").where("complete", "==", false).limit(100).get()]);
      result = { resetId: row.data()?.resetInProgress ?? null, jobs: jobs.docs.map(job => ({ id: job.id, phase: job.data().phase })) };
    }
    else throw new AccessError("invalid-action");
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return errorResponse(error); }
}
