import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, ExportDatasetSchema, ExportFormatSchema } from "@/contracts/schemas";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ dataset: string }> }
) {
  const { dataset } = await context.params;
  const dsParsed = ExportDatasetSchema.safeParse(dataset);
  const fmtParsed = ExportFormatSchema.safeParse(req.nextUrl.searchParams.get("format") ?? "json");

  if (!dsParsed.success || !fmtParsed.success) {
    return NextResponse.json(
      apiError(
        "VALIDATION_ERROR",
        "Unsupported dataset or export format. Allowed: systems, claims, sources, timeline, media, lineage, industry, conflicts, coverage, countries, research_gaps (json/csv/jsonl)."
      ),
      { status: 422 }
    );
  }

  const exported = getAtlasService().exportDataset(dsParsed.data, fmtParsed.data);
  return new NextResponse(exported.body, {
    status: 200,
    headers: {
      "Content-Type": exported.contentType,
      "Content-Disposition": `attachment; filename="${exported.filename}"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
