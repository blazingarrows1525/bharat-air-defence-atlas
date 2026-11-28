import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, MediaQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = MediaQuerySchema.safeParse({
    systemId: sp.get("systemId") ?? "",
    mediaType: sp.get("mediaType") ?? "",
    evidenceRole: sp.get("evidenceRole") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid media query parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listMedia(parsed.data));
}
