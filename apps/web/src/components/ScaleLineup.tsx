"use client";

import React, { useId, useMemo, useState } from "react";
import Link from "next/link";
import { PhoneFirstSet } from "./PhoneFirstSet";
import { phoneExtra } from "./phone-first-set";
import { resolveAirframe, sideProfile, specFor, type ResolvedAirframe } from "@/domain/airframe-spec";
import {
  CONFIDENCE_LABEL,
  LINEUP_GROUP_LABEL,
  formatMetres,
  type Lineup,
  type LineupGroup,
  type LineupRound,
} from "@/domain/exhibit-lineup";

/**
 * P3: every measured round standing nose-up at true relative scale, beside a 1.8 m figure, with a
 * legend that names each one. Pointing at a round or its legend entry shows what it is, which
 * record its length rests on and how its exterior is known. Drawing inks are theme tokens.
 */

const STATUS_LABEL: Record<string, string> = {
  in_indian_service: "In Indian service",
  reported_indian_service: "Reported in Indian service",
  contracted: "Contracted",
  indian_trials: "In Indian trials",
  planned: "Planned",
  retired_from_indian_service: "Retired from Indian service",
  cancelled: "Cancelled",
  family_round_unconfirmed: "Family round not confirmed for India",
  global_comparator: "Global comparator, not in Indian service",
};

export interface Drawn {
  round: LineupRound;
  a: ResolvedAirframe;
  side: ReturnType<typeof sideProfile>;
  halfSpanM: number;
}

export function drawn(round: LineupRound): Drawn {
  const spec = specFor(round.missileId, round.silhouette, round.airframe ? [round.airframe] : []);
  const a = resolveAirframe(spec, round.lengthM, round.diameterM);
  const side = sideProfile(a);
  const halfSpanM = Math.max(
    a.d / 2,
    ...side.body.map(([, y]) => Math.abs(y)),
    ...side.surfaces.flatMap((s) => s.points.map(([, y]) => Math.abs(y)))
  );
  return { round, a, side, halfSpanM };
}

/** One round drawn nose-up: station x (m from the tail) runs up the page, radius y across it. */
export function RoundSilhouette({ d, cx, baseY, scale, active = false }: { d: Drawn; cx: number; baseY: number; scale: number; active?: boolean }) {
  // React's ids carry characters that some engines reject inside url(#...); keep them plain.
  const clipId = `clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pt = ([x, y]: [number, number]) => `${(cx + y * scale).toFixed(1)},${(baseY - x * scale).toFixed(1)}`;
  const body = d.side.body.map(pt).join(" ");
  const [g0] = d.a.zones.guidance;
  const tone = active ? "fill-accent" : "fill-ink-2";
  const accentTone = active ? "fill-accent-hover" : "fill-ink-3";
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <polygon points={body} />
        </clipPath>
      </defs>
      {d.side.surfaces.map((s, i) => (
        <polygon key={i} points={s.points.map(pt).join(" ")} className={`${accentTone} stroke-canvas`} strokeWidth={0.6} />
      ))}
      <polygon points={body} className={`${tone} stroke-canvas`} strokeWidth={0.6} />
      {/* The nose (guidance section) and a separable booster read as their own parts. */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={cx - d.halfSpanM * scale - 2} y={baseY - d.a.L * scale - 2} width={d.halfSpanM * 2 * scale + 4} height={(d.a.L - g0) * scale + 2} className={accentTone} />
        {d.a.boosterEnd !== null && (
          <rect x={cx - d.halfSpanM * scale - 2} y={baseY - d.a.boosterEnd * scale} width={d.halfSpanM * 2 * scale + 4} height={1} className="fill-canvas" />
        )}
      </g>
    </g>
  );
}

const H = 460;
const TOP = 24;
const BASE = H - 30;
const GAP = 18;
const PERSON_M = 1.8;

/** A standing 1.8 m figure for scale, feet on the baseline. */
export function Person({ x, scale, baseY = BASE }: { x: number; scale: number; baseY?: number }) {
  const h = PERSON_M * scale;
  const y = (f: number) => baseY - f * h;
  const w = h * 0.26;
  return (
    <g className="fill-ink-3" aria-hidden="true">
      <circle cx={x} cy={y(0.935)} r={h * 0.065} />
      <path
        d={`M ${x - w / 2} ${y(0.83)} Q ${x} ${y(0.86)} ${x + w / 2} ${y(0.83)} L ${x + w * 0.42} ${y(0.5)} L ${x + w * 0.2} ${y(0.5)} L ${x + w * 0.22} ${baseY} L ${x + w * 0.04} ${baseY} L ${x} ${y(0.47)} L ${x - w * 0.04} ${baseY} L ${x - w * 0.22} ${baseY} L ${x - w * 0.2} ${y(0.5)} L ${x - w * 0.42} ${y(0.5)} Z`}
      />
    </g>
  );
}

function RefNote({ round }: { round: LineupRound }) {
  const ref = round.lengthRef;
  if (!ref) return <span>from the variant&apos;s verified specification</span>;
  if (ref.claimId)
    return (
      <span>
        claim{" "}
        <Link href={`/systems/${round.systemSlug}#claims-heading`} className="font-mono text-accent-ink underline underline-offset-2">
          {ref.claimId}
        </Link>
      </span>
    );
  if (ref.sourceId)
    return (
      <span>
        source{" "}
        <Link href={`/sources/${ref.sourceId}`} className="font-mono text-accent-ink underline underline-offset-2">
          {ref.sourceId}
        </Link>
      </span>
    );
  return null;
}

export function ScaleLineup({ lineup, headingId }: { lineup: Lineup; headingId?: string }) {
  const [group, setGroup] = useState<"all" | LineupGroup>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const groups = useMemo(() => (Object.keys(LINEUP_GROUP_LABEL) as LineupGroup[]).filter((g) => lineup.rounds.some((r) => r.group === g)), [lineup]);
  const shown = useMemo(() => (group === "all" ? lineup.rounds : lineup.rounds.filter((r) => r.group === group)), [group, lineup]);
  const items = useMemo(() => shown.map(drawn), [shown]);

  const maxL = Math.max(PERSON_M, ...items.map((d) => d.a.L));
  const scale = (BASE - TOP) / maxL;
  const personX = 58;
  const placed: Array<{ d: Drawn; cx: number }> = [];
  let cursor = personX + PERSON_M * scale * 0.4 + GAP + 6;
  for (const d of items) {
    const w = Math.max(d.halfSpanM * 2 * scale, 6);
    placed.push({ d, cx: cursor + w / 2 });
    cursor += w + GAP;
  }
  const W = Math.max(cursor + 8, 520);
  const ticks = Array.from({ length: Math.floor(maxL) + 1 }, (_, i) => i);
  const active = items.find((d) => d.round.missileId === activeId)?.round ?? null;

  return (
    <figure className="space-y-5" aria-labelledby={headingId}>
      <div role="group" aria-label="Show rounds by status" className="flex flex-wrap gap-2">
        {(["all", ...groups] as const).map((g) => {
          const pressed = group === g;
          const count = g === "all" ? lineup.rounds.length : lineup.rounds.filter((r) => r.group === g).length;
          return (
            <button
              key={g}
              type="button"
              aria-pressed={pressed}
              onClick={() => {
                setGroup(g);
                setActiveId(null);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                pressed ? "border-accent-line bg-accent-tint text-ink" : "border-line text-ink-2 hover:border-line-strong hover:text-ink"
              }`}
            >
              {g === "all" ? "Every measured round" : LINEUP_GROUP_LABEL[g]} <span className="atlas-figures text-ink-3">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-[10px] border border-line bg-surface-3/70 p-3 sm:p-5">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="p3-lineup mx-auto block h-auto w-full"
          style={{ maxWidth: W * 1.15 }}
          role="group"
          aria-label={`${shown.length} rounds standing at true relative scale beside a 1.8 metre figure`}
          onMouseLeave={() => setActiveId(null)}
        >
          {/* Metre ruler and baseline. */}
          {ticks.map((m) => (
            <g key={m} aria-hidden="true">
              <line x1={20} x2={m % 2 === 0 ? 34 : 28} y1={BASE - m * scale} y2={BASE - m * scale} className="stroke-line-strong" strokeWidth={1} />
              {m % 2 === 0 && m > 0 && (
                <text x={36} y={BASE - m * scale + 4} className="fill-ink-3 font-sans" fontSize={12}>
                  {m} m
                </text>
              )}
              {m > 0 && <line x1={personX - 10} x2={W - 8} y1={BASE - m * scale} y2={BASE - m * scale} className="stroke-line-soft" strokeWidth={0.6} strokeDasharray="2 6" />}
            </g>
          ))}
          <line x1={20} x2={20} y1={BASE} y2={BASE - maxL * scale} className="stroke-line-strong" strokeWidth={1} aria-hidden="true" />
          <line x1={20} x2={W - 8} y1={BASE} y2={BASE} className="stroke-line-strong" strokeWidth={1} aria-hidden="true" />
          <Person x={personX + PERSON_M * scale * 0.2} scale={scale} />
          {placed.map(({ d, cx }) => {
            const on = d.round.missileId === activeId;
            return (
              <a
                key={d.round.missileId}
                href={`/systems/${d.round.systemSlug}`}
                data-round={d.round.missileId}
                data-active={on ? "true" : "false"}
                aria-label={`${d.round.name}, ${d.round.systemName}, ${formatMetres(d.round.lengthM)} long`}
                onMouseEnter={() => setActiveId(d.round.missileId)}
                onFocus={() => setActiveId(d.round.missileId)}
              >
                {/* A generous invisible hit area: thin rounds are hard to point at. */}
                <rect x={cx - Math.max(9, d.halfSpanM * scale + 4)} y={BASE - d.a.L * scale - 6} width={Math.max(18, d.halfSpanM * 2 * scale + 8)} height={d.a.L * scale + 10} className="fill-transparent" />
                <RoundSilhouette d={d} cx={cx} baseY={BASE} scale={scale} active={on} />
              </a>
            );
          })}
        </svg>
      </div>

      <figcaption aria-live="polite" className="min-h-[5.5rem] rounded-[10px] border border-line bg-surface p-4 sm:p-5">
        {active ? (
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-baseline">
            <div>
              <p className="font-display text-2xl font-bold leading-tight text-ink">{active.name}</p>
              <p className="mt-1 text-sm text-ink-2">
                <Link href={`/systems/${active.systemSlug}`} className="text-accent-ink underline underline-offset-4">
                  {active.systemName}
                </Link>
                . {STATUS_LABEL[active.status] ?? active.status}. {CONFIDENCE_LABEL[active.confidence]}.
              </p>
            </div>
            <dl className="atlas-figures grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              <dt className="text-ink-3">Length</dt>
              <dd className="text-right font-semibold text-ink">{formatMetres(active.lengthM)}</dd>
              <dt className="text-ink-3">Diameter</dt>
              <dd className="text-right font-semibold text-ink">{active.diameterDocumented ? formatMetres(active.diameterM) : "Not publicly verified"}</dd>
              <dd className="col-span-2 text-ink-3">
                Length <RefNote round={active} />
              </dd>
            </dl>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-ink-2">
            Point at a round, or pick one below, to see what it is and which record its length rests on.
            Every body, wing and fin is drawn at the same scale as the 1.8 m figure.
          </p>
        )}
      </figcaption>

      <PhoneFirstSet as="ul" ariaLabel="Rounds in the line-up, longest first" className="grid grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3" total={shown.length} firstSet={6} noun="rounds">
        {shown.map((r, i) => (
          <li key={r.missileId} {...phoneExtra(i, 6)}>
            <button
              type="button"
              onMouseEnter={() => setActiveId(r.missileId)}
              onFocus={() => setActiveId(r.missileId)}
              onClick={() => setActiveId(r.missileId)}
              aria-pressed={activeId === r.missileId}
              className={`flex w-full items-baseline justify-between gap-4 rounded-[6px] px-2.5 py-1.5 text-left text-sm transition ${
                activeId === r.missileId ? "bg-accent-tint text-ink" : "text-ink-2 hover:bg-surface hover:text-ink"
              }`}
            >
              <span className="truncate">{r.name}</span>
              <span className="atlas-figures shrink-0 text-ink-3">{formatMetres(r.lengthM)}</span>
            </button>
          </li>
        ))}
      </PhoneFirstSet>

      {lineup.unmeasured.length > 0 && (
        <p className="max-w-[78ch] text-sm leading-relaxed text-ink-3">
          Not drawn, because no length is publicly verified:{" "}
          {lineup.unmeasured.map((u, i) => (
            <React.Fragment key={u.missileId}>
              {i > 0 && ", "}
              <Link href={`/systems/${u.systemSlug}`} className="text-ink-2 underline underline-offset-2 hover:text-accent-ink">
                {u.name}
              </Link>
            </React.Fragment>
          ))}
          .
        </p>
      )}
    </figure>
  );
}
