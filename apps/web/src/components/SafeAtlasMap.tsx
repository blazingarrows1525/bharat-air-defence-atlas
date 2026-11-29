"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, GlobeHemisphereEast, MapPin, ShieldWarning } from "@phosphor-icons/react";
import type { CountryProfileRecord, CoverageUniverseRecord } from "@/domain/types";

function getRoleBadge(role: CountryProfileRecord["atlas_role"]) {
  switch (role) {
    case "primary_focus":
      return {
        label: "Primary Focus",
        classes: "border-[#E08E36] bg-[#2A1F12] text-[#F3AE5C]",
        pinFill: "#E08E36",
      };
    case "verified_origin_partner":
      return {
        label: "Verified Origin / Partner",
        classes: "border-emerald-500/40 bg-emerald-950/60 text-emerald-300",
        pinFill: "#34D399",
      };
    case "export_recipient":
      return {
        label: "Export Partner",
        classes: "border-sky-400/40 bg-sky-950/60 text-sky-300",
        pinFill: "#38BDF8",
      };
    case "global_comparator":
      return {
        label: "Global Comparator Baseline",
        classes: "border-amber-400/50 bg-[#23190F] text-[#F3AE5C]",
        pinFill: "#FBBF24",
      };
    case "universe_queued":
    default:
      return {
        label: "Universe Queued (0 Verified)",
        classes: "border-slate-500/40 bg-slate-900 text-slate-300",
        pinFill: "#94A3B8",
      };
  }
}

export function SafeAtlasMap({
  countries,
  universe,
}: {
  countries: CountryProfileRecord[];
  universe: CoverageUniverseRecord;
}) {
  const [selectedCountryId, setSelectedCountryId] = useState<string>("country_ind");
  const selected =
    countries.find((c) => c.country_id === selectedCountryId) ?? countries[0];

  const byId = new Map(countries.map((c) => [c.country_id, c]));
  const india = byId.get("country_ind");
  const partnerArcs: Array<{ fromId: string; toId: string; label: string; color: string }> = [
    { fromId: "country_rus", toId: "country_ind", label: "S-75 / Pechora / Volna / Osa / S-400", color: "#34D399" },
    { fromId: "country_isr", toId: "country_ind", label: "SPYDER & Joint Barak-8", color: "#34D399" },
    { fromId: "country_gbr", toId: "country_ind", label: "Sea Cat Licensed Fit", color: "#34D399" },
    { fromId: "country_ind", toId: "country_arm", label: "Akash Export Clearance", color: "#38BDF8" },
  ];

  return (
    <div className="space-y-8">
      {/* Safety & Coarse Geography Notice */}
      <div
        role="note"
        className="flex flex-wrap items-start gap-3 rounded-[4px] border border-[#F3AE5C]/40 bg-[#17120B] p-4 text-xs text-[#F1F5F9]"
      >
        <ShieldWarning size={18} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-mono font-semibold text-[#F3AE5C]">
            Strict Non-Operational Geography &amp; Coarse-Graining Policy
          </p>
          <p className="leading-relaxed text-[#B0BEC5]">
            Plots generalised country-level origin/export relationships and officially disclosed public
            test ranges only ({universe.version} · cut-off {universe.data_cutoff}). Active unit
            deployments, squadron sites, radar coverage rings, and targeting corridors are strictly omitted.
          </p>
        </div>
      </div>

      {/* Interactive Stylized World Schematic + Selected Country Inspector */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#F1F5F9]">
              <GlobeHemisphereEast size={18} weight="bold" className="text-[#F3AE5C]" aria-hidden="true" />
              <span>CoverageUniverse Country Graph ({countries.length} Countries)</span>
            </h2>
            <span className="font-mono text-[11px] text-[#8FA1B3]">
              Select any country node to inspect origins &amp; gaps
            </span>
          </div>

          <div className="relative overflow-hidden rounded-[4px] border border-[#263244] bg-[#0B1016]">
            <svg
              viewBox="0 0 1000 500"
              role="img"
              aria-label="Stylised safe country-level map connecting verified SAM development partners and queued comparative nations"
              className="h-auto w-full select-none"
            >
              {/* Longitude/Latitude graticule grid */}
              {[100, 200, 300, 400].map((y) => (
                <line key={`lat-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="#172130" strokeWidth="1" />
              ))}
              {[200, 400, 600, 800].map((x) => (
                <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="500" stroke="#172130" strokeWidth="1" />
              ))}

              {/* Simplified non-political continental outlines (stylised cartographic backdrop) */}
              <path
                d="M115,95 L295,88 L320,165 L265,245 L210,235 L160,185 Z"
                fill="#121B27"
                stroke="#263244"
                strokeWidth="1.5"
              />
              <path
                d="M250,255 L345,270 L325,405 L270,425 L240,335 Z"
                fill="#121B27"
                stroke="#263244"
                strokeWidth="1.5"
              />
              <path
                d="M445,85 L555,75 L570,175 L460,180 Z"
                fill="#121B27"
                stroke="#263244"
                strokeWidth="1.5"
              />
              <path
                d="M455,205 L585,205 L595,355 L520,390 L465,305 Z"
                fill="#121B27"
                stroke="#263244"
                strokeWidth="1.5"
              />
              <path
                d="M565,72 L875,78 L895,215 L815,280 L690,268 L625,210 L565,165 Z"
                fill="#121B27"
                stroke="#263244"
                strokeWidth="1.5"
              />
              <path
                d="M780,320 L890,325 L885,405 L785,395 Z"
                fill="#121B27"
                stroke="#263244"
                strokeWidth="1.5"
              />

              {/* Bilateral Partner & Origin Transfer Arcs */}
              {india &&
                partnerArcs.map((arc) => {
                  const a = byId.get(arc.fromId);
                  const b = byId.get(arc.toId);
                  if (!a || !b) return null;
                  const x1 = a.map_point.x_pct * 10;
                  const y1 = a.map_point.y_pct * 5;
                  const x2 = b.map_point.x_pct * 10;
                  const y2 = b.map_point.y_pct * 5;
                  const cx = (x1 + x2) / 2;
                  const cy = Math.min(y1, y2) - 42;
                  return (
                    <path
                      key={`${arc.fromId}-${arc.toId}`}
                      d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                      fill="none"
                      stroke={arc.color}
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                  );
                })}

              {/* Coarse Country Nodes */}
              {countries.map((c) => {
                const cx = c.map_point.x_pct * 10;
                const cy = c.map_point.y_pct * 5;
                const isSelected = c.country_id === selected?.country_id;
                const badge = getRoleBadge(c.atlas_role);
                const r = c.atlas_role === "primary_focus" ? 13 : 9;
                const labelDy = c.country_id === "country_fra" ? 22 : c.country_id === "country_gbr" ? -16 : -16;

                return (
                  <g
                    key={c.country_id}
                    className="cursor-pointer"
                    onClick={() => setSelectedCountryId(c.country_id)}
                  >
                    {isSelected && (
                      <circle cx={cx} cy={cy} r={r + 8} fill="none" stroke="#F3AE5C" strokeWidth="2" />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={badge.pinFill}
                      stroke="#0B1016"
                      strokeWidth="2"
                    />
                    <text
                      x={cx}
                      y={cy + labelDy}
                      textAnchor="middle"
                      fill={isSelected ? "#F3AE5C" : "#F1F5F9"}
                      fontSize="13"
                      fontWeight={isSelected ? "700" : "500"}
                      fontFamily="monospace"
                    >
                      {c.iso_alpha3} ({c.origin_or_joint_system_ids.length})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {countries.map((c) => {
              const active = c.country_id === selected?.country_id;
              return (
                <button
                  key={c.country_id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCountryId(c.country_id)}
                  className={`rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
                    active
                      ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                      : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
                  }`}
                >
                  {c.name} ({c.origin_or_joint_system_ids.length})
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Country Panel */}
        {selected && (
          <aside
            aria-label="Selected country summary"
            className="flex flex-col justify-between space-y-4 rounded-[4px] border border-[#263244] bg-[#121923] p-5 lg:col-span-4"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="rounded-[4px] border border-[#3B4C66] bg-[#0B1016] px-2 py-0.5 text-[#F1F5F9]">
                  {selected.iso_alpha3} · {selected.region_band}
                </span>
                <span
                  className={`rounded-[4px] border px-2 py-0.5 font-semibold ${getRoleBadge(selected.atlas_role).classes}`}
                >
                  {getRoleBadge(selected.atlas_role).label}
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold text-[#F1F5F9]">{selected.name}</h3>
              <p className="text-xs leading-relaxed text-[#B0BEC5]">{selected.relationship_summary}</p>
              <p className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-3 text-xs leading-relaxed text-[#F1F5F9]">
                {selected.notes}
              </p>

              {selected.safe_public_sites.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[#F3AE5C]">
                    <MapPin size={14} weight="bold" aria-hidden="true" />
                    <span>Public Test &amp; Industrial References ({selected.safe_public_sites.length})</span>
                  </p>
                  <ul className="space-y-1.5 text-xs text-[#B0BEC5]">
                    {selected.safe_public_sites.slice(0, 3).map((s) => (
                      <li key={s.site_name} className="rounded-[4px] border border-[#263244] bg-[#0B1016] p-2">
                        <strong className="text-[#F1F5F9]">{s.site_name}</strong> ({s.region})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <Link
              href={`/countries/${selected.slug}`}
              className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#E08E36] px-4 py-2.5 font-mono text-xs font-semibold text-[#0B1016] hover:bg-[#F3AE5C]"
            >
              <span>Open Country Dossier &amp; Gaps</span>
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </aside>
        )}
      </section>

      {/* Accessible Full Country Table */}
      <section aria-labelledby="country-table-heading" className="space-y-3">
        <h2 id="country-table-heading" className="font-display text-xl font-bold text-[#F1F5F9]">
          Verified &amp; Queued Country Denominator Table ({countries.length})
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-label="Global CoverageUniverse country index"
          className="overflow-x-auto rounded-[4px] border border-[#263244] bg-[#121923]"
        >
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#263244] bg-[#141D29] font-mono text-[11px] uppercase tracking-wider text-[#B0BEC5]">
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Atlas Role</th>
                <th className="px-4 py-3">Verified Origin / Joint Systems</th>
                <th className="px-4 py-3">Scope Summary</th>
                <th className="px-4 py-3">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {countries.map((c) => {
                const badge = getRoleBadge(c.atlas_role);
                return (
                  <tr key={c.country_id} className="align-top hover:bg-[#0B1016]/60">
                    <td className="px-4 py-3 font-semibold text-[#F1F5F9]">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-[#8FA1B3]">{c.region_band}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block whitespace-nowrap rounded-[4px] border px-2 py-0.5 font-mono text-[11px] font-medium ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#F3AE5C]">
                      {c.origin_or_joint_system_ids.length}
                    </td>
                    <td className="px-4 py-3 text-[#B0BEC5]">{c.notes}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/countries/${c.slug}`}
                        className="whitespace-nowrap font-mono text-[#F3AE5C] hover:underline"
                      >
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
