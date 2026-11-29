import { NextRequest, NextResponse } from "next/server";
import { getAtlasService, getSharedAtlasRepository } from "@/application/atlas-service";
import { apiError } from "@/contracts/schemas";
import { getSharedPostgresRepositoryIfConfigured } from "@/infrastructure/postgres/postgres-repository";
import { requireEditorialPermission } from "@/infrastructure/security/editorial-auth-guard";
import { runIsolatedQuarantineScan } from "@/infrastructure/security/quarantine-worker";

export const runtime = "nodejs";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function GET(req: NextRequest) {
  const guard = requireEditorialPermission(req, "quarantine:read");
  if (guard.response) return guard.response;

  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const uploads = pgRepo
    ? await pgRepo.listQuarantinedUploads()
    : getAtlasService().listQuarantinedUploads();

  return NextResponse.json({ uploads });
}

export async function POST(req: NextRequest) {
  const guard = requireEditorialPermission(req, "quarantine:upload", { isMutation: true });
  if (guard.response) return guard.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Expected multipart/form-data with 'file' field."),
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      apiError("VALIDATION_ERROR", "Missing uploaded file under 'file' form key."),
      { status: 422 }
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      apiError("PAYLOAD_TOO_LARGE", `Upload size ${file.size} exceeds 5 MB quarantine cap.`),
      { status: 413 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const repo = getSharedAtlasRepository();
  const scan = await runIsolatedQuarantineScan({
    repoRoot: repo.getRepoRoot(),
    filename: file.name,
    declaredMime: file.type || "application/pdf",
    bytes: buffer,
    maxBytes: MAX_UPLOAD_BYTES,
  });

  const uploadParams = {
    uploadId: scan.uploadId,
    originalFilename: file.name,
    declaredMime: file.type || "application/pdf",
    detectedKind: scan.result.detected_kind,
    sha256: scan.result.sha256,
    byteSize: scan.result.byte_size,
    pageCount: scan.result.page_count,
    extractedTextPreview: scan.result.extracted_text_preview,
    fullExtractedText: scan.result.full_extracted_text,
    scanStatus: scan.result.scan_status,
    safetyNotes: scan.result.safety_notes,
    uploadedBy: guard.user.username,
  };
  const pgRepo = await getSharedPostgresRepositoryIfConfigured();
  const record = pgRepo
    ? await pgRepo.recordQuarantinedUpload(uploadParams)
    : getAtlasService().recordQuarantinedUpload(uploadParams);

  if (!scan.result.ok) {
    return NextResponse.json(
      {
        error: {
          code: "UNSAFE_UPLOAD_REJECTED",
          message: scan.result.safety_notes,
        },
        upload: record,
      },
      { status: 400 }
    );
  }

  return NextResponse.json({ upload: record }, { status: 201 });
}
