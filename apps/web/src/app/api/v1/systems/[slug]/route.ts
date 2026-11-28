import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const dossier = getAtlasService().getSystemDossier(slug);

  if (!dossier) {
    return NextResponse.json(
      apiError("NOT_FOUND", `Verified system dossier '${slug}' was not found or is still unverified.`),
      { status: 404 }
    );
  }

  return NextResponse.json(dossier);
}
