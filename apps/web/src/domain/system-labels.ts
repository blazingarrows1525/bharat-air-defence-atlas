/**
 * Reader-facing labels for the canonical taxonomy and programme-status codes. The codes stay the
 * data contract; pages show these labels instead of the code with its underscores removed.
 * Unknown codes fall back to the code with underscores replaced, so a new value never breaks a page.
 */
const TAXONOMY_LABEL: Record<string, string> = {
  sr_point_sam: "Short-range point-defence SAM",
  sr_mobile_qrsam: "Short-range mobile quick-reaction SAM",
  mr_area_sam: "Medium-range area-defence SAM",
  lr_area_sam: "Long-range area-defence SAM",
  naval_point_sam: "Naval point-defence SAM",
  naval_area_sam: "Naval area-defence SAM",
  manpads: "Man-portable air defence (MANPADS)",
  vehicle_vshorad: "Vehicle-mounted very-short-range air defence",
  air_to_air_adapted: "Air-to-air missile adapted for surface launch",
  gun_missile_hybrid: "Gun-missile hybrid",
  bmd_interceptor: "Ballistic missile defence interceptor",
};

const STATUS_LABEL: Record<string, string> = {
  indigenous_inducted: "Indigenous, inducted",
  co_developed: "Co-developed",
  imported_inducted: "Imported, inducted",
  imported_upgraded: "Imported, upgraded",
  imported_contracted: "Imported, under contract",
  operational_upgraded: "In service, upgraded",
  in_service: "In service",
  under_development_trial: "In development and trials",
  legacy_partial_retirement: "Legacy, partly retired",
  legacy_retired: "Legacy, retired",
  cancelled_closed: "Cancelled or closed",
  global_comparator: "Global comparator",
};

const fallback = (code: string) => code.replace(/_/g, " ");

export function formatTaxonomyLabel(code: string): string {
  return TAXONOMY_LABEL[code] ?? fallback(code);
}

export function formatProgrammeStatus(code: string): string {
  return STATUS_LABEL[code] ?? fallback(code);
}
