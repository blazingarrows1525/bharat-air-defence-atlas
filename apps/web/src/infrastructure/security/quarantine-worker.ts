import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { QuarantineScanStatus } from "../../domain/types";

export interface QuarantineWorkerResult {
  ok: boolean;
  scan_status: QuarantineScanStatus;
  detected_kind: string;
  sha256: string;
  byte_size: number;
  page_count: number | null;
  extracted_text_preview: string;
  full_extracted_text: string;
  safety_notes: string;
}

export function resolveQuarantineDir(repoRoot: string): string {
  const isReadOnly =
    process.env.VERCEL === "1" ||
    process.env.NETLIFY === "true" ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

  if (!isReadOnly) {
    const localDir = path.join(repoRoot, "apps", "web", ".data", "quarantine");
    try {
      fs.mkdirSync(localDir, { recursive: true });
      fs.accessSync(localDir, fs.constants.W_OK);
      return localDir;
    } catch {
      // Fall through cleanly to temp directory if bundle directory is read-only
    }
  }

  const tmpDir = path.join(os.tmpdir(), "bharat-air-defence-atlas", "quarantine");
  fs.mkdirSync(tmpDir, { recursive: true });
  return tmpDir;
}

export function sanitizeUploadFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 96) || "upload.bin";
}

/**
 * Persists bytes strictly inside the isolated quarantine directory and invokes
 * the Python pypdf inspection script with shell=false (THR-07).
 */
export async function runIsolatedQuarantineScan(params: {
  repoRoot: string;
  filename: string;
  declaredMime: string;
  bytes: Buffer;
  maxBytes?: number;
}): Promise<{ uploadId: string; stagedPath: string; result: QuarantineWorkerResult }> {
  const maxBytes = params.maxBytes ?? 5 * 1024 * 1024;
  const uploadId = `upl_${randomUUID().slice(0, 12)}`;
  const safeName = sanitizeUploadFilename(params.filename);
  const quarantineDir = resolveQuarantineDir(params.repoRoot);
  const stagedPath = path.join(quarantineDir, `${uploadId}_${safeName}`);

  if (params.bytes.length > maxBytes) {
    return {
      uploadId,
      stagedPath,
      result: {
        ok: false,
        scan_status: "rejected_unsafe",
        detected_kind: "oversized",
        sha256: "",
        byte_size: params.bytes.length,
        page_count: null,
        extracted_text_preview: "",
        full_extracted_text: "",
        safety_notes: `Upload rejected before Python worker: ${params.bytes.length} > ${maxBytes} bytes.`,
      },
    };
  }

  fs.writeFileSync(stagedPath, params.bytes);

  const workerScript = path.join(params.repoRoot, "scripts", "quarantine_extract.py");
  const pythonBin = process.env.ATLAS_QUARANTINE_PYTHON?.trim() || "python";

  const stdoutText = await new Promise<string>((resolve) => {
    const child = spawn(
      /*turbopackIgnore: true*/ pythonBin,
      [
        workerScript,
        "--input",
        stagedPath,
        "--declared-mime",
        params.declaredMime,
        "--max-bytes",
        String(maxBytes),
      ],
      { shell: false, timeout: 15_000 }
    );
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => {
      out += String(d);
    });
    child.stderr.on("data", (d) => {
      err += String(d);
    });
    child.on("error", (spawnErr) => {
      resolve(
        JSON.stringify({
          ok: false,
          scan_status: "rejected_unsafe",
          detected_kind: "worker_spawn_failed",
          sha256: "",
          byte_size: params.bytes.length,
          page_count: null,
          extracted_text_preview: "",
          full_extracted_text: "",
          safety_notes: `Isolated worker failed to start (${spawnErr.message}).`,
        })
      );
    });
    child.on("close", () => {
      if (out.trim()) {
        resolve(out.trim());
      } else {
        resolve(
          JSON.stringify({
            ok: false,
            scan_status: "rejected_unsafe",
            detected_kind: "worker_empty_output",
            sha256: "",
            byte_size: params.bytes.length,
            page_count: null,
            extracted_text_preview: "",
            full_extracted_text: "",
            safety_notes: `Isolated worker produced no JSON output: ${err.slice(0, 180)}`,
          })
        );
      }
    });
  });

  // Delete staged file immediately if rejected or unparseable so payloads never linger on disk
  let parsed: QuarantineWorkerResult;
  try {
    parsed = JSON.parse(stdoutText) as QuarantineWorkerResult;
  } catch {
    parsed = {
      ok: false,
      scan_status: "rejected_unsafe",
      detected_kind: "worker_invalid_json",
      sha256: "",
      byte_size: params.bytes.length,
      page_count: null,
      extracted_text_preview: "",
      full_extracted_text: "",
      safety_notes: "Isolated worker emitted malformed JSON output; upload rejected fail-closed.",
    };
  }
  if (!parsed.ok && fs.existsSync(stagedPath)) {
    fs.unlinkSync(stagedPath);
  }

  return { uploadId, stagedPath, result: parsed };
}
