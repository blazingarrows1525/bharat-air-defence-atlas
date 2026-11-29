import { NextRequest, NextResponse } from "next/server";
import { getAtlasService } from "@/application/atlas-service";
import { apiError, CorrectionCreateSchema } from "@/contracts/schemas";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { SlidingWindowRateLimiter } from "@/infrastructure/security/rate-limiter";

export const runtime = "nodejs";

const correctionLimiter = new SlidingWindowRateLimiter(10, 60_000);

export async function POST(req: NextRequest) {
  const clientKey = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = correctionLimiter.consume(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      apiError("RATE_LIMITED", "Correction submission limit reached. Please wait a minute."),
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

  const parsed = CorrectionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid correction submission", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const record = pgRepo
    ? await pgRepo.createCorrection(parsed.data)
    : getAtlasService().submitCorrection(parsed.data);
  return NextResponse.json(
    {
      correction: {
        correctionId: record.correction_id,
        status: record.status,
        createdAt: record.created_at,
      },
      message:
        "Correction queued for editorial verification. Public records remain unchanged until an editor reviews the suggested source.",
    },
    { status: 201 }
  );
}
