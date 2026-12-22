import { NextResponse } from "next/server";
import { onlineTesting } from "@/lib/config/environment";
import { AccessError, getAdminServices, trustedAccount } from "@/lib/backend/admin";
import { bearer, errorResponse } from "@/lib/backend/http";
import { onlineReference } from "@/lib/storage/reference";
import { downloadOnlineImage } from "@/lib/storage/server";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    if (!onlineTesting()) throw new AccessError("not-found", 404);
    const path = new URL(request.url).searchParams.get("path"), ref = onlineReference(path, "image");
    if (!ref) throw new AccessError("image-not-found", 404);
    const { db } = getAdminServices();
    const publicRow = (await db.doc(`givingPublicProposals/${ref.proposalId}`).get()).data();
    let allowed = publicRow?.status === "published" && publicRow?.image?.path === path;
    if (!allowed && bearer(request)) {
      const account = await trustedAccount(bearer(request));
      const privateRow = (await db.doc(`givingProposals/${ref.proposalId}`).get()).data();
      allowed = privateRow?.image?.path === path && (account.profile.role === "organiser" || privateRow?.creatorUid === account.identity.uid);
    }
    if (!allowed) throw new AccessError("image-not-found", 404);
    return new NextResponse(new Uint8Array(await downloadOnlineImage(path!)), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=60" } });
  } catch (error) { return errorResponse(error); }
}
