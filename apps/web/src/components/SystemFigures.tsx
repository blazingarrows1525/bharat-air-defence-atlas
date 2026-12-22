"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Person, RoundSilhouette, drawn } from "./ScaleLineup";
import { buildLineup, formatMetres } from "@/domain/exhibit-lineup";
import type { MissileFactKey, MissileTypeView, SamSystemRecord, VariantRecord } from "@/domain/types";

/**
 * P7: the first things a reader asks of a dossier, how big, how heavy, how fast, each taken from
 * the round's own cited facts and linked to its record. A figure nobody has published says so.
 */
const FIGURES: Array<{ key: MissileFactKey; label: string; show: (v: number) => string }> = [
  { key: "length_mm", label: "Length", show: (v) => formatMetres(v / 1000) },
  { key: "diameter_mm", label: "Diameter", show: (v) => `${v.toLocaleString("en-IN")} mm` },
  { key: "mass_kg", label: "Launch weight", show: (v) => `${v.toLocaleString("en-IN")} kg` },
  { key: "speed_mach", label: "Top speed", show: (v) => `Mach ${v}` },
  { key: "range_km_max", label: "Published range", show: (v) => `${v} km` },
  { key: "altitude_km_max", label: "Published altitude", show: (v) => `${v} km` },
];

export function KeyFigures({ missiles, selectedId, onSelect }: { missiles: MissileTypeView[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const round = missiles.find((m) => m.missile_id === selectedId) ?? missiles[0];
  if (!round) return null;
  return (
    <section aria-labelledby="key-figures" className="border-t border-line pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="key-figures" className="font-display text-xl font-bold text-ink">
          {round.name}
        </h2>
        {missiles.length > 1 && (
          <label className="flex items-center gap-2 text-sm text-ink-2">
            Missile
            <select value={round.missile_id} onChange={(e) => onSelect(e.target.value)} className="min-h-11 rounded border border-line-strong bg-canvas px-3 text-sm text-ink">
              {missiles.map((m) => (
                <option key={m.missile_id} value={m.missile_id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <dl className="atlas-figures mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
        {FIGURES.map(({ key, label, show }) => {
          const fact = round.facts.find((f) => f.key === key && f.value !== null);
          return (
            <div key={key}>
              <dt className="text-sm text-ink-3">{label}</dt>
              {fact?.value ? (
                <dd>
                  <span className="block font-display text-2xl font-bold leading-tight text-ink">{show(fact.value)}</span>
                  <Link href={fact.claim_id ? "#claims-heading" : `/sources/${fact.source_id}`} className="text-sm text-accent-ink underline underline-offset-4">
                    {fact.evidence_status === "officially_documented" ? "Official source" : "Reported source"}
                    <span className="sr-only"> for {label.toLowerCase()}</span>
                  </Link>
                </dd>
              ) : (
                <dd className="text-base text-ink-2">Not published</dd>
              )}
            </div>
          );
        })}
      </dl>
    </section>
  );
}

const W = 640;
const H = 276;
const BASE = H - 2;

/** The system's measured rounds beside a 1.8 m figure, nose up, all at one scale. */
export function SystemScale({ system, missiles, variants }: { system: SamSystemRecord; missiles: MissileTypeView[]; variants: VariantRecord[] }) {
  const { items, unmeasured } = useMemo(() => {
    const lineup = buildLineup([{ system, missiles, variants }], { includeComparators: true });
    const measured = new Set(lineup.rounds.map((r) => r.missileId));
    return { items: lineup.rounds.map(drawn), unmeasured: missiles.filter((m) => !measured.has(m.missile_id)).map((m) => m.name) };
  }, [system, missiles, variants]);
  const names = items.map((d) => `${d.round.name}, ${formatMetres(d.round.lengthM)}`);

  if (items.length === 0) {
    return (
      <p className="border-y border-line py-5 text-base leading-relaxed text-ink-2">
        No length has been published for this system&rsquo;s missiles, so the atlas does not draw one to scale.
      </p>
    );
  }
  const tallest = Math.max(2, ...items.map((d) => d.a.L));
  const scale = (BASE - 18) / tallest;
  const slot = (W - 130) / items.length;
  const centre = (i: number) => 130 + slot * (i + 0.5);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`At one scale beside a 1.8 metre person: ${names.join("; ")}.`} className="h-auto w-full">
        <line x1={0} x2={W} y1={BASE} y2={BASE} className="stroke-line-strong" />
        <Person x={62} scale={scale} baseY={BASE} />
        {items.map((d, i) => (
          <RoundSilhouette key={d.round.missileId} d={d} cx={centre(i)} baseY={BASE} scale={scale} />
        ))}
      </svg>
      {items.length <= 7 && (
        // HTML, not SVG text, so the labels keep their size when the drawing shrinks on a phone.
        <div aria-hidden="true" className={`atlas-figures relative mt-1 h-5 text-sm text-ink-2 ${items.length > 4 ? "max-sm:hidden" : ""}`}>
          <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(62 / W) * 100}%` }}>
            1.8 m
          </span>
          {items.map((d, i) => (
            <span key={d.round.missileId} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(centre(i) / W) * 100}%` }}>
              {formatMetres(d.round.lengthM)}
            </span>
          ))}
        </div>
      )}
      <figcaption className="mt-2 text-sm leading-relaxed text-ink-2">
        {names.join("; ")}.{unmeasured.length > 0 && ` No published length: ${unmeasured.join(", ")}.`}
      </figcaption>
    </figure>
  );
}
