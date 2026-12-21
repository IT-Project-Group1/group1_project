import { NextRequest, NextResponse } from "next/server";
import { publicProjectImage } from "@/features/student-voting/public-server";
import { createVotingAdminStore, downloadPublicProjectImage, VotingServerError } from "@/features/student-voting/server-rest";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    const path = await publicProjectImage(createVotingAdminStore(), request.nextUrl.searchParams.get("round"), request.nextUrl.searchParams.get("project"));
    const bytes = await downloadPublicProjectImage(path);
    return new NextResponse(bytes, { headers: { "Content-Type": path.endsWith(".webp") ? "image/webp" : "image/jpeg", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    return NextResponse.json({ error: { code: error instanceof VotingServerError ? error.code : "voting-unavailable" } }, { status: error instanceof VotingServerError ? error.status : 503, headers: { "Cache-Control": "no-store" } });
  }
}
