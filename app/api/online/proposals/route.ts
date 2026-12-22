import { NextResponse } from "next/server";
import { onlineTesting } from "@/lib/config/environment";
import { AccessError, getAdminServices, trustedAccount } from "@/lib/backend/admin";
import { bearer, checkOrigin, readJson, errorResponse } from "@/lib/backend/http";
import { rateLimit } from "@/lib/backend/rate-limit";
import { reserveUpload, submitOnlineProposal, reviewOnlineProposal, publicProposal, onlineEvidence } from "@/features/project-proposals/online-server";
import { cleanupExpiredUploads, storageAdmin } from "@/lib/storage/server";
import { onlineReference } from "@/lib/storage/reference";
import { validDocumentId } from "@/lib/backend/proposal-access";
const headers = { "Cache-Control": "private, no-store" };
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    if (!onlineTesting()) throw new AccessError("not-found", 404);
    const account = await trustedAccount(bearer(request));
    const params = new URL(request.url).searchParams, evidenceId = params.get("evidence");
    if (evidenceId) {
      if (account.profile.role !== "organiser") throw new AccessError("organiser-required", 403);
      return NextResponse.json(await onlineEvidence(evidenceId), { headers });
    }
    const query = getAdminServices().db.collection("givingProposals");
    const rows = await (params.has("mine") ? query.where("creatorUid", "==", account.identity.uid).where("status", "==", "published") : account.profile.role === "organiser" ? query : query.where("status", "==", "published")).limit(500).get();
    return NextResponse.json(rows.docs.map(row => publicProposal(row.id, row.data())), { headers });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: Request) {
  try {
    if (!onlineTesting()) throw new AccessError("not-found", 404);
    checkOrigin(request); const account = await trustedAccount(bearer(request)), body = await readJson(request);
    await rateLimit(`proposal-${account.identity.uid}`, 30, 60_000);
    switch (body.action) {
      case "reserve": return NextResponse.json(await reserveUpload(account.identity.uid, body), { headers });
      case "submit": return NextResponse.json(await submitOnlineProposal(account.identity.uid, body), { headers });
      case "review": if (account.profile.role !== "organiser") throw new AccessError("organiser-required", 403); await reviewOnlineProposal(validDocumentId(body.id), body.decision); break;
      case "cleanup": return NextResponse.json({ removed: await cleanupExpiredUploads(account.identity.uid) }, { headers });
      case "document": {
        if (account.profile.role !== "organiser") throw new AccessError("organiser-required", 403);
        const evidence = await onlineEvidence(validDocumentId(body.id)), ref = onlineReference(evidence?.file?.path, "evidence");
        if (!ref) throw new AccessError("file-unavailable", 404);
        const { data, error } = await storageAdmin().storage.from(ref.bucket).createSignedUrl(ref.object, 60, { download: evidence!.file!.name });
        if (error || !data) throw new AccessError("file-unavailable", 503);
        return NextResponse.json({ url: data.signedUrl }, { headers });
      }
      default: throw new AccessError("invalid-request");
    }
    return NextResponse.json({ ok: true }, { headers });
  } catch (error) { return errorResponse(error); }
}
