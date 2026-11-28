import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/contracts/schemas";
import type { EditorialSessionUser } from "@/domain/types";
import {
  readSessionFromRequest,
  roleHasPermission,
  verifySameOriginMutation,
  type EditorialPermission,
} from "./rbac";

export function requireEditorialPermission(
  req: NextRequest,
  permission: EditorialPermission,
  options?: { isMutation?: boolean }
): { user: EditorialSessionUser; response: null } | { user: null; response: NextResponse } {
  if (options?.isMutation && !verifySameOriginMutation(req)) {
    return {
      user: null,
      response: NextResponse.json(
        apiError("CSRF_ORIGIN_MISMATCH", "Cross-origin mutation rejected under editorial policy."),
        { status: 403 }
      ),
    };
  }

  const user = readSessionFromRequest(req);
  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        apiError("UNAUTHORIZED", "Editorial authentication required."),
        { status: 401 }
      ),
    };
  }

  if (!roleHasPermission(user.role, permission)) {
    return {
      user: null,
      response: NextResponse.json(
        apiError(
          "FORBIDDEN",
          `Role '${user.role}' lacks required permission '${permission}'.`
        ),
        { status: 403 }
      ),
    };
  }

  return { user, response: null };
}
