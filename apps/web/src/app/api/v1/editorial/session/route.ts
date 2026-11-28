import { NextRequest, NextResponse } from "next/server";
import {
  isEditorialAuthConfigured,
  readSessionFromRequest,
} from "@/infrastructure/security/rbac";
import { getStorageBackendStatus } from "@/infrastructure/postgres/postgres-repository";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const configured = isEditorialAuthConfigured();
  const user = configured ? readSessionFromRequest(req) : null;
  const storage = getStorageBackendStatus();

  return NextResponse.json({
    configured,
    authenticated: user !== null,
    user,
    storageMode: storage.mode,
  });
}
