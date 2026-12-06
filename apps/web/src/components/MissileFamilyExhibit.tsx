"use client";

import React from "react";
import { ArrowSquareOut, FilmSlate, Camera, RocketLaunch, Waveform } from "@phosphor-icons/react";
import { recordingsForMissile } from "@/domain/launch-acoustics";
import { isPreClickImageUrl, sanitizeExternalUrl } from "@/domain/invariants";
import { ArchiveImage } from "@/components/ArchiveImage";
import type { LaunchRecordingView, MediaAssetWithLinks, MissileFactKey, MissileServiceStatus, MissileTypeView } from "@/domain/types";

/**
 * Missile types of a system, drawn to scale against a metre rule and a 1.75 m person, then a
 * cited fact sheet and the proof media (photos, launch videos) for the selected type.
 */

const CLASS_DEFAULT_LENGTH_M = { manpads: 1.6, short: 3, medium: 5.5, long: 7.5 } as const;
const PERSON_M = 1.75;

const STATUS_LABEL: Record<MissileServiceStatus, string> = {
  in_indian_service: "In Indian service",
  indian_trials: "In Indian trials",
  reported_indian_service: "Reported in Indian service",
  retired_from_indian_service: "Retired from Indian service",
  cancelled: "Programme closed",
  contracted: "Contracted for India",
  planned: "Planned",
  family_round_unconfirmed: "Fired by this system family; Indian loadout not confirmed",
  global_comparator: "Global comparator, not in Indian service",
};

const FACT_LABEL: Record<MissileFactKey, string> = {
  designation: "Designation",
  range_km_max: "Maximum range",
  altitude_km_max: "Maximum altitude",
  length_mm: "Length",
  diameter_mm: "Diameter",
  mass_kg: "Launch mass",
  speed_mach: "Speed",
  warhead_kg: "Warhead",
  stages: "Stages",
  propulsion: "Propulsion",
  guidance: "Guidance",
  note: "Record",
};

const EVIDENCE_LABEL = {
  officially_documented: "Officially documented",
  corroborated: "Corroborated",
  reported: "Reported",
  manufacturer_stated: "Manufacturer stated",
} as const;

function factValue(f: MissileTypeView["facts"][number]): string {
  if (f.value_text) return f.value_text;
  if (typeof f.value !== "number") return "";
  switch (f.key) {
    case "length_mm":
      return `${(f.value / 1000).toFixed(2)} m`;
    case "diameter_mm":
      return `${f.value} mm`;
    case "speed_mach":
      return `Mach ${f.value}`;
    default:
      return `${f.value.toLocaleString("en-IN")} ${f.unit ?? ""}`.trim();
  }
}

function lengthOf(m: MissileTypeView): { metres: number; documented: boolean } {
  const f = m.facts.find((x) => x.key === "length_mm" && typeof x.value === "number");
  return f && typeof f.value === "number" ? { metres: f.value / 1000, documented: true } : { metres: CLASS_DEFAULT_LENGTH_M[m.class_hint], documented: false };
}

/** Side silhouette, nose up, drawn in a box of the given pixel height. */
function Silhouette({ heightPx, stages, documented }: { heightPx: number; stages: 1 | 2 | null; documented: boolean }) {
  const w = Math.max(10, heightPx * 0.075);
  const body = w * 0.42;
  const cx = 22;
  const nose = Math.min(heightPx * 0.2, body * 3.4);
  const booster = stages === 2 ? heightPx * 0.36 : 0;
  const bw = body * 1.45;
  const top = 2;
  const bottom = top + heightPx;
  const stroke = documented ? undefined : "4 3";
  return (
    <svg width={44} height={heightPx + 2} viewBox={`0 0 44 ${heightPx + 2}`} aria-hidden="true" className="block">
      <path
        d={[
          `M ${cx} ${top}`,
          `Q ${cx + body * 0.9} ${top + nose * 0.55} ${cx + body / 2} ${top + nose}`,
          `L ${cx + body / 2} ${bottom - booster}`,
          booster ? `L ${cx + bw / 2} ${bottom - booster + 4} L ${cx + bw / 2} ${bottom}` : `L ${cx + body / 2} ${bottom}`,
          booster ? `L ${cx - bw / 2} ${bottom} L ${cx - bw / 2} ${bottom - booster + 4}` : `L ${cx - body / 2} ${bottom}`,
          `L ${cx - body / 2} ${bottom - booster}`,
          `L ${cx - body / 2} ${top + nose}`,
          `Q ${cx - body * 0.9} ${top + nose * 0.55} ${cx} ${top} Z`,
        ].join(" ")}
        fill={documented ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={documented ? 0 : 1.5}
        strokeDasharray={stroke}
      />
      {[-1, 1].map((sgn) => (
        <path
          key={sgn}
          d={`M ${cx + (sgn * (booster ? bw : body)) / 2} ${bottom - Math.max(4, heightPx * 0.02)} l ${sgn * w * 0.55} 0 l ${-sgn * w * 0.55} ${-Math.max(8, heightPx * 0.09)} Z`}
          fill={documented ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={documented ? 0 : 1.2}
          strokeDasharray={stroke}
        />
      ))}
    </svg>
  );
}

export interface MissileFamilyExhibitProps {
  systemName: string;
  missiles: MissileTypeView[];
  media: MediaAssetWithLinks[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onFly: (id: string) => void;
  /** Launch clips with measured audio; natural-sound ones are offered as the round's launch sound. */
  recordings?: LaunchRecordingView[];
}

export function MissileFamilyExhibit({ systemName, missiles, media, selectedId, onSelect, onFly, recordings = [] }: MissileFamilyExhibitProps) {
  if (missiles.length === 0) return null;
  const selected = missiles.find((m) => m.missile_id === selectedId) ?? missiles[0]!;
  const lengths = missiles.map(lengthOf);
  const maxM = Math.max(PERSON_M, ...lengths.map((l) => l.metres));
  const PX = 230;
  const BAND = PX;
  const px = (m: number) => Math.max(18, (m / maxM) * PX);
  const step = maxM > 8 ? 2 : maxM > 3 ? 1 : 0.5;
  const ticks: number[] = [];
  for (let v = 0; v <= maxM + 1e-6; v += step) ticks.push(v);
  const mediaById = new Map(media.map((m) => [m.media_id, m]));
  const proofs = selected.media_ids.map((id) => mediaById.get(id)).filter((m): m is MediaAssetWithLinks => Boolean(m));
  const sounds = recordingsForMissile(recordings, selected.missile_id);

  return (
    <section aria-labelledby="missile-types-heading" className="space-y-5">
      <div className="max-w-[70ch]">
        <h2 id="missile-types-heading" className="font-display text-2xl font-bold text-ink">
          Missile types
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-2">
          {missiles.length === 1 ? "One missile type is" : `${missiles.length} missile types are`} documented for {systemName}, drawn to scale from published lengths. Dashed
          outlines mark rounds whose length is not published. Choose one for its cited facts, proof media and a flight in the simulator.
        </p>
      </div>

      {/* To-scale lineup: scale, person and every silhouette share one drawing band of height BAND. */}
      <div className="overflow-x-auto border border-line bg-surface">
        <div className="flex min-w-max items-start px-4 pb-3 pt-6">
          <div className="relative mr-3 shrink-0" style={{ height: BAND, width: 52 }} aria-hidden="true">
            {ticks.map((v) => (
              <div key={v} className="absolute right-0 flex translate-y-1/2 items-center gap-1" style={{ bottom: (v / maxM) * PX }}>
                <span className="whitespace-nowrap font-mono text-[10px] tabular-nums text-ink-3">{v} m</span>
                <span className="h-px w-2 bg-ink-3" />
              </div>
            ))}
            <span className="absolute bottom-0 right-0 w-px bg-line-strong" style={{ height: PX }} />
          </div>
          <figure className="mr-4 flex w-12 shrink-0 flex-col items-center text-ink-3" aria-label="A 1.75 m person for scale">
            <div className="flex items-end" style={{ height: BAND }}>
              <svg width={28} height={px(PERSON_M)} viewBox={`0 0 28 ${px(PERSON_M)}`} aria-hidden="true" className="block">
                <circle cx={14} cy={px(PERSON_M) * 0.07} r={px(PERSON_M) * 0.07} fill="currentColor" />
                <rect x={14 - px(PERSON_M) * 0.08} y={px(PERSON_M) * 0.15} width={px(PERSON_M) * 0.16} height={px(PERSON_M) * 0.85} rx={px(PERSON_M) * 0.05} fill="currentColor" />
              </svg>
            </div>
            <figcaption className="mt-2 text-[10px]">1.75 m</figcaption>
          </figure>
          {missiles.map((m, i) => {
            const l = lengths[i]!;
            const active = m.missile_id === selected.missile_id;
            return (
              <button
                key={m.missile_id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(m.missile_id)}
                className={`group flex w-28 shrink-0 flex-col items-center border-b-2 px-1 pb-1 text-center transition ${active ? "border-accent text-ink" : "border-transparent text-ink-3 hover:text-ink"}`}
              >
                <span className={`flex items-end ${active ? "text-accent" : ""}`} style={{ height: BAND }}>
                  <Silhouette heightPx={px(l.metres)} stages={m.stages} documented={l.documented} />
                </span>
                <span className="mt-2 text-xs font-semibold leading-tight text-ink">{m.name}</span>
                <span className="mt-0.5 font-mono text-[10px] text-ink-3">{l.documented ? `${l.metres.toFixed(2)} m` : "length not published"}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected missile: cited facts and proof media */}
      <div className="grid grid-cols-1 gap-px border border-line bg-line lg:grid-cols-12">
        <div className="bg-canvas p-5 lg:col-span-7">
          <p className="text-xs text-accent-ink">{STATUS_LABEL[selected.status]}</p>
          <h3 className="mt-1 font-display text-xl font-bold text-ink">{selected.name}</h3>
          <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-ink-2">{selected.summary}</p>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {selected.facts.map((f, i) => (
              <div key={`${f.key}-${i}`} className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[9rem_1fr]">
                <dt className="text-xs text-ink-3">{FACT_LABEL[f.key]}</dt>
                <dd className="text-sm text-ink">
                  <span className="font-semibold">{factValue(f)}</span>
                  <span className="mt-0.5 block text-xs text-ink-3">
                    {EVIDENCE_LABEL[f.evidence_status]}
                    {f.claim_id ? ` · claim ${f.claim_id}` : ""}
                    {f.source ? (
                      <>
                        {" · "}
                        {sanitizeExternalUrl(f.source.canonical_url) ? (
                          <a href={sanitizeExternalUrl(f.source.canonical_url)!} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-accent-ink">
                            {f.source.publisher}
                            <ArrowSquareOut size={11} weight="bold" className="ml-0.5 inline" aria-hidden="true" />
                            <span className="sr-only"> (opens a new tab): {f.source.title}</span>
                          </a>
                        ) : (
                          <span>{f.source.publisher}</span>
                        )}
                      </>
                    ) : null}
                    {f.locator ? ` · ${f.locator}` : ""}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <button type="button" onClick={() => onFly(selected.missile_id)} className="mt-4 inline-flex items-center gap-2 border border-accent-edge bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover">
            <RocketLaunch size={16} weight="bold" aria-hidden="true" />
            Fly the {selected.name} in the simulator
          </button>
        </div>
        <div className="bg-canvas p-5 lg:col-span-5">
          <h4 className="text-sm font-semibold text-ink">Proof: photographs and launch videos</h4>
          {proofs.length === 0 ? (
            <p className="mt-2 text-sm leading-relaxed text-ink-3">
              No rights-cleared photograph or video of this round is in the archive yet. The system&apos;s other media are in the documentary archive below.
            </p>
          ) : (
            <ul className="mt-3 grid grid-cols-2 gap-3">
              {proofs.map((p) => (
                <li key={p.media_id}>
                  <a href={`#media-${p.media_id}`} className="group block">
                    <span className="relative block aspect-[4/3] overflow-hidden border border-line bg-surface">
                      {p.thumbnail_url && isPreClickImageUrl(p.thumbnail_url) ? (
                        <ArchiveImage
                          src={p.thumbnail_url}
                          alt=""
                          width={p.image_width}
                          height={p.image_height}
                          sizes="(max-width: 768px) 45vw, 200px"
                          className="h-full w-full object-cover transition group-hover:scale-[1.03]"
                        />
                      ) : (
                        // YouTube clips: no thumbnail until the visitor plays the clip (no pre-click request to Google).
                        <span className="flex h-full w-full items-center justify-center text-ink-3">
                          <FilmSlate size={28} weight="bold" aria-hidden="true" />
                        </span>
                      )}
                      <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 bg-canvas/90 px-1.5 py-0.5 text-[10px] text-ink">
                        {p.media_type === "video" ? <FilmSlate size={11} weight="bold" aria-hidden="true" /> : <Camera size={11} weight="bold" aria-hidden="true" />}
                        {p.media_type === "video" ? "Video" : "Photo"}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-xs leading-snug text-ink group-hover:text-accent-ink group-hover:underline">{p.title}</span>
                    <span className="block text-[10px] text-ink-3">{p.event_date ?? p.publication_date ?? "Date not verified"}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs leading-relaxed text-ink-3">Each item opens its full record below, with rights, attribution and what it does not prove.</p>
          <h4 className="mt-5 flex items-center gap-1.5 border-t border-line pt-4 text-sm font-semibold text-ink">
            <Waveform size={15} weight="bold" aria-hidden="true" />
            Launch sound
          </h4>
          {sounds.length === 0 ? (
            <p className="mt-2 text-sm leading-relaxed text-ink-3">
              No openly licensed recording with this round&apos;s own launch sound was located. The simulator&apos;s model sound is synthesised from the flight.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {sounds.map((r) => (
                <li key={r.recording_id} className="text-sm leading-relaxed">
                  <a href={`#media-${r.media_id}`} className="font-semibold text-ink underline underline-offset-4 hover:text-accent-ink">
                    {r.title}
                  </a>
                  <span className="block text-xs text-ink-3">
                    Natural sound, launch heard at {r.launch_at_s?.toFixed(2)} s · {r.publisher}, {r.licence_label}
                    {r.missile_ids.length === 0 ? " · the source does not name the round" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {sounds.length > 0 && (
            <button type="button" onClick={() => onFly(selected.missile_id)} className="mt-3 inline-flex items-center gap-2 border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-canvas">
              <RocketLaunch size={14} weight="bold" aria-hidden="true" />
              Hear it with the simulated launch
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
