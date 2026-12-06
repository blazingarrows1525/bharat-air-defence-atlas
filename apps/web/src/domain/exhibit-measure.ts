/**
 * Slice S11: the exhibit's measuring tool. Each number the 3D and 2D exhibit draws is listed with
 * its basis, so a reader can see which figures are cited and which are not:
 *   - length and diameter: the round's cited fact (claim id or source id), a variant's verified
 *     spec, or the class-typical size when nothing is published;
 *   - fin span (tip to tip across opposed surfaces): never published for these rounds, so it is
 *     an estimate: the surface proportion read from a photograph times the cited diameter.
 */
import type { AirframeBasis, AirframeSpec, ResolvedAirframe } from "./airframe-spec";
import type { AirframeDims } from "./exhibit-airframe";
import type { MissileTypeView } from "./types";

export type MeasureKey = "length" | "diameter" | "fin_span";
export type MeasureBasisKind = "cited" | "variant_spec" | "estimated" | "class_typical";

export interface ExhibitMeasurement {
  key: MeasureKey;
  label: string;
  /** Value in metres, as drawn. */
  metres: number;
  /** Display value, e.g. "5.87 m" or "350 mm". */
  value: string;
  basisKind: MeasureBasisKind;
  /** The id shown next to the number: a claim id, source id, variant id or photograph id. */
  ref: string | null;
  /** Plain-language basis, e.g. "claim clm_akash_011". */
  basis: string;
}

function factRef(m: MissileTypeView | null, key: "length_mm" | "diameter_mm"): string | null {
  const f = m?.facts.find((x) => x.key === key && typeof x.value === "number" && x.value > 0);
  if (!f) return null;
  return f.claim_id ?? f.source_id ?? null;
}

function refText(ref: string): string {
  return ref.startsWith("clm_") ? `claim ${ref}` : `source ${ref}`;
}

function surfacesBasis(spec: AirframeSpec): AirframeBasis | null {
  return spec.basis.find((b) => b.part === "surfaces") ?? null;
}

/** Largest tip-to-tip span across opposed surfaces (sets with an even count), in metres. */
export function finSpanMetres(a: ResolvedAirframe): number | null {
  const spans = a.surfaces.filter((s) => s.count >= 2 && s.count % 2 === 0).map((s) => 2 * (s.r + s.span));
  return spans.length > 0 ? Math.max(...spans) : null;
}

const mm = (m: number) => `${Math.round(m * 1000)} mm`;

export function exhibitMeasurements(
  round: MissileTypeView | null,
  dims: AirframeDims,
  airframe: ResolvedAirframe,
): ExhibitMeasurement[] {
  const out: ExhibitMeasurement[] = [];

  const lengthRef = dims.lengthDocumented ? factRef(round, "length_mm") : null;
  out.push({
    key: "length",
    label: "Length",
    metres: dims.lengthM,
    value: `${dims.lengthM.toFixed(2)} m`,
    ...(lengthRef
      ? { basisKind: "cited" as const, ref: lengthRef, basis: refText(lengthRef) }
      : dims.lengthDocumented
        ? {
            basisKind: "variant_spec" as const,
            ref: round?.variant_ids[0] ?? null,
            basis: `verified variant specification${round?.variant_ids[0] ? ` (${round.variant_ids[0]})` : ""}`,
          }
        : { basisKind: "class_typical" as const, ref: null, basis: "class-typical size: length not published" }),
  });

  const diaRef = dims.diameterDocumented ? factRef(round, "diameter_mm") : null;
  out.push({
    key: "diameter",
    label: "Body diameter",
    metres: dims.diameterM,
    value: mm(dims.diameterM),
    ...(diaRef
      ? { basisKind: "cited" as const, ref: diaRef, basis: refText(diaRef) }
      : { basisKind: "estimated" as const, ref: null, basis: "estimated from the length and a class-typical slenderness: diameter not published" }),
  });

  const span = finSpanMetres(airframe);
  if (span !== null) {
    const photo = surfacesBasis(airframe.spec);
    const scaleNote = diaRef ? "the cited diameter" : "the estimated diameter";
    out.push({
      key: "fin_span",
      label: "Fin span (tip to tip)",
      metres: span,
      value: `≈ ${mm(span)}`,
      basisKind: photo ? "estimated" : "class_typical",
      ref: photo?.ref ?? null,
      basis: photo
        ? `estimated: surface proportion read from photograph ${photo.ref}, times ${scaleNote}; not a published figure`
        : "class-typical surfaces: not a published figure",
    });
  }
  return out;
}

/** Short on-drawing label: value and the id it rests on. */
export function measurementLabel(m: ExhibitMeasurement): string {
  const tag =
    m.basisKind === "cited" || m.basisKind === "variant_spec"
      ? m.ref ?? "cited"
      : m.basisKind === "estimated"
        ? "estimated"
        : "class-typical";
  return `${m.value} · ${tag}`;
}
