import fs from "node:fs";
import path from "node:path";
import type { ThreeDAssetMetadata } from "../../domain/types";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Loads non-operational 3D/2D exterior visual asset provenance records from
 * docs/3D_ASSET_REGISTER.csv so visualiser attribution never duplicates metadata in JSX.
 */
export function loadThreeDAssetRegister(repoRoot: string): ThreeDAssetMetadata[] {
  const csvPath = path.join(repoRoot, "docs", "3D_ASSET_REGISTER.csv");
  if (!fs.existsSync(csvPath)) return [];

  const raw = fs.readFileSync(csvPath, "utf8").trim();
  if (!raw) return [];
  const lines = raw.split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]!);
  const idx = (col: string) => headers.indexOf(col);

  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const get = (col: string) => cols[idx(col)] ?? "";
    return {
      asset_id: get("asset_id"),
      system_id: get("system_id"),
      variant_id: get("variant_id"),
      asset_name: get("asset_name"),
      asset_origin: get("asset_origin"),
      creator_or_source: get("creator_or_source"),
      source_url: get("source_url"),
      licence: get("licence"),
      attribution_wording: get("attribution_wording"),
      modelling_references: get("modelling_references"),
      documented_features: get("documented_features"),
      approximated_features: get("approximated_features"),
      accuracy_label: get("accuracy_label"),
      format: get("format"),
      poly_budget: get("poly_budget"),
      status: get("status"),
      last_reviewed_at: get("last_reviewed_at"),
    };
  });
}
