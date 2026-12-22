import { NextResponse } from "next/server";
import { onlineTesting } from "@/lib/config/environment";
import { AccessError, getAdminServices, trustedAccount } from "@/lib/backend/admin";
import { bearer, checkOrigin, readJson, errorResponse } from "@/lib/backend/http";
import { validSchedule, decodeSchedule, manualProposals } from "@/lib/round-timing";
export const runtime = "nodejs";
export async function GET() { try { if (!onlineTesting()) throw new AccessError("not-found", 404); return NextResponse.json(decodeSchedule((await getAdminServices().db.doc("givingPublicSettings/schedule").get()).data()), { headers: { "Cache-Control": "no-store" } }); } catch (error) { return errorResponse(error); } }
export async function POST(request: Request) {
  try {
    if (!onlineTesting()) throw new AccessError("not-found", 404); checkOrigin(request); const account = await trustedAccount(bearer(request), true), body = await readJson(request), { db } = getAdminServices();
    await db.runTransaction(async tx => {
      const ref = db.doc("givingRoundSchedules/university"), prior = decodeSchedule((await tx.get(ref)).data());
      const profile = (await tx.get(db.doc(`givingAccounts/${account.identity.uid}`))).data();
      const round = prior?.activeRoundId ? (await tx.get(db.doc(`givingVotingRounds/${prior.activeRoundId}`))).data() : null;
      if (!profile || profile.disabled || profile.role !== "organiser" || profile.claimsPending) throw new AccessError("organiser-required", 403);
      if (!round || round.status !== "draft" || round.deletionPending) throw new AccessError("method-locked", 409);
      let updated;
      if (typeof body.enabled === "boolean") updated = manualProposals(prior, body.enabled);
      else { if (!body.input || typeof body.input !== "object" || !validSchedule(body.input as never)) throw new AccessError("invalid_round_schedule"); updated = { ...prior, ...(body.input as object), submissionsEnabled: prior?.submissionsEnabled ?? false }; }
      // Round selection and source are managed through the round configuration only.
      if (updated.activeRoundId !== prior?.activeRoundId || updated.proposalSource !== prior?.proposalSource) throw new AccessError("invalid_round_schedule");
      tx.set(ref, updated); tx.set(db.doc("givingPublicSettings/schedule"), updated);
    });
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
