import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, TimelineQuerySchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = TimelineQuerySchema.safeParse({
    systemId: sp.get("systemId") ?? "",
    serviceId: sp.get("serviceId") ?? "",
    eventType: sp.get("eventType") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid timeline filter parameters", parsed.error.flatten()),
      { status: 422 }
    );
  }

  return NextResponse.json(getAtlasService().listTimeline(parsed.data));
}
