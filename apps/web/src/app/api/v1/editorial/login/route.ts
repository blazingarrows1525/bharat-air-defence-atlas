import { NextRequest, NextResponse } from "next/server";
import { apiError, EditorialLoginSchema } from "@/contracts/schemas";
import {
  authenticateEditorialCredentials,
  EDITORIAL_SESSION_COOKIE,
  signEditorialSessionToken,
  verifySameOriginMutation,
} from "@/infrastructure/security/rbac";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json(
      apiError("CSRF_ORIGIN_MISMATCH", "Cross-origin login rejected."),
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(apiError("INVALID_JSON", "Malformed JSON request body"), {
      status: 400,
    });
  }

  const parsed = EditorialLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Invalid editorial credentials format", parsed.error.flatten()),
      { status: 422 }
    );
  }

  const auth = authenticateEditorialCredentials(parsed.data.username, parsed.data.password);
  if (!auth.configured) {
    return NextResponse.json(
      apiError(
        "AUTH_NOT_CONFIGURED",
        "Editorial RBAC workspace is disabled until ATLAS_SESSION_SECRET and ATLAS_ADMIN_CREDENTIALS are provisioned."
      ),
      { status: 503 }
    );
  }

  if (!auth.user) {
    return NextResponse.json(
      apiError("INVALID_CREDENTIALS", "Invalid username or password."),
      { status: 401 }
    );
  }

  const token = signEditorialSessionToken(auth.user);
  if (!token) {
    return NextResponse.json(
      apiError("AUTH_NOT_CONFIGURED", "Unable to sign session token without ATLAS_SESSION_SECRET."),
      { status: 503 }
    );
  }

  const res = NextResponse.json({ authenticated: true, user: auth.user });
  res.cookies.set(EDITORIAL_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 3600 * 8,
  });
  return res;
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json(
      apiError("CSRF_ORIGIN_MISMATCH", "Cross-origin logout rejected."),
      { status: 403 }
    );
  }
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(EDITORIAL_SESSION_COOKIE);
  return res;
}
