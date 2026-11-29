import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, ArchiveContributionCreateSchema } from "@/contracts/schemas";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { SlidingWindowRateLimiter } from "@/infrastructure/security/rate-limiter";

export const runtime = "nodejs";

const contributionLimiter = new SlidingWindowRateLimiter(10, 60_000);

export async function POST(req: NextRequest) {
  const clientKey = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = contributionLimiter.consume(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      apiError("RATE_LIMITED", "Archive contribution submission limit reached. Please wait a minute."),
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_JSON", "Request body must be valid JSON"), {
      status: 400,
    });
  }

  const parsed = ArchiveContributionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid archive contribution submission", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const created = pgRepo
    ? await pgRepo.createArchiveContribution(parsed.data)
    : getAtlasService().submitArchiveContribution(parsed.data);
  return NextResponse.json(
    {
      contribution: {
        contributionId: created.contribution_id,
        status: created.status,
        consentVersion: created.consent_version,
        attributionPreference: created.attribution_preference,
        createdAt: created.created_at,
      },
      message:
        "Submission recorded inside protected archival quarantine. Nothing enters public search, AI citations, or system dossiers without editorial verification and rights confirmation.",
    },
    { status: 201 }
  );
}
