import { NextRequest, NextResponse } from "next/server";
import { queryResearchAssistant } from "@/application/assistant-service";
import { apiError, AssistantQuerySchema } from "@/contracts/schemas";
import { SlidingWindowRateLimiter } from "@/infrastructure/security/rate-limiter";

export const runtime = "nodejs";

const assistantLimiter = new SlidingWindowRateLimiter(30, 60_000);

export async function POST(req: NextRequest) {
  const clientKey = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = assistantLimiter.consume(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      apiError("RATE_LIMITED", "Too many assistant requests. Please wait before retrying."),
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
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

  const parsed = AssistantQuerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid assistant question payload", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const result = await queryResearchAssistant(parsed.data);
  return NextResponse.json(result);
}
