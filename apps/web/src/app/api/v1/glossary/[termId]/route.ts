import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ termId: string }> }
) {
  const { termId } = await context.params;
  const service = getAtlasService();
  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const term = (pgRepo ? await pgRepo.getGlossaryTerm(termId) : null) ?? service.getGlossaryTerm(termId);

  if (!term) {
    return NextResponse.json(
      apiError("NOT_FOUND", `Glossary term '${termId}' does not exist in the canonical lexicon.`),
      { status: 404 }
    );
  }

  // Public detail view separates authoritative translations from unreviewed machine_drafts transparently
  const approvedTranslations = term.translations.filter(
    (tr) => tr.status === "approved" || tr.status === "human_reviewed"
  );
  const pendingDraftLanguages = term.translations
    .filter((tr) => tr.status === "machine_draft")
    .map((tr) => tr.language_tag);

  const relatedSystems = service
    .listSystemsCatalog({ page: 1, pageSize: 50 })
    .systems.filter((s) => term.related_system_ids.includes(s.system_id));
  const sources = service
    .listSources({})
    .sources.filter((s) => term.source_evidence_ids.includes(s.source_id));

  return NextResponse.json({
    term: {
      ...term,
      translations: approvedTranslations,
      pending_draft_languages: pendingDraftLanguages,
    },
    relatedSystems,
    sources,
    datasetVersion: service.getDatasetVersion(),
  });
}
