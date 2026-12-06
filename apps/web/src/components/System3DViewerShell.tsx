"use client";

import React, { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  ArrowsCounterClockwise,
  ArrowsIn,
  ArrowsOut,
  ArrowsOutLineHorizontal,
  Blueprint,
  Cube,
  Info,
  Package,
  PersonSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import type { MissileTypeView, SamSystemRecord, ThreeDAssetMetadata, VariantRecord } from "@/domain/types";
import { describeAirframe, resolveAirframe, specFor, type FeatureBasis } from "@/domain/airframe-spec";
import { sanitizeExternalUrl } from "@/domain/invariants";
import { roundDims } from "@/domain/exhibit-airframe";
import { exhibitMeasurements, measurementLabel, type ExhibitMeasurement } from "@/domain/exhibit-measure";
import { useMotionPreference } from "./MotionProvider";
import { System2DSchematic } from "./System2DSchematic";

class ViewerErrorBoundary extends Component<
  { onFail: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onFail: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const LazySystem3DScene = dynamic(() => import("./System3DScene"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-busy="true"
      className="atlas-grid-bg flex h-[340px] w-full flex-col items-center justify-center gap-3 rounded-[4px] border border-line bg-canvas p-6 font-mono text-sm text-ink-3 sm:h-[380px]"
    >
      <div className="h-12 w-52 animate-pulse rounded-[4px] border border-dashed border-line-strong bg-surface/80 motion-reduce:animate-none" />
      <span>Initialising interactive 3D exterior silhouette...</span>
    </div>
  ),
});

const emptySubscribe = () => () => {};
let cachedWebglSupport: boolean | null = null;

function getWebglSupport(): boolean {
  if (cachedWebglSupport !== null) return cachedWebglSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    cachedWebglSupport = Boolean(gl);
    (gl as WebGLRenderingContext | null)?.getExtension?.("WEBGL_lose_context")?.loseContext();
  } catch {
    cachedWebglSupport = false;
  }
  return cachedWebglSupport;
}

export function System3DViewerShell({
  system,
  variants,
  threeDAssets = [],
  defaultMode = "2d",
  missiles = [],
}: {
  system: SamSystemRecord;
  variants: VariantRecord[];
  threeDAssets?: ThreeDAssetMetadata[];
  defaultMode?: "2d" | "3d";
  /** Catalogued rounds: the 3D exterior takes its length and diameter from them (Slice F10). */
  missiles?: MissileTypeView[];
}) {
  const silhouette = system.schematic_profile?.silhouette_type ?? "two_stage_command";
  // Slice F11: one exhibit per catalogued round, built from its airframe spec and cited figures.
  const [roundId, setRoundId] = useState<string | null>(missiles[0]?.missile_id ?? null);
  const round = missiles.find((m) => m.missile_id === roundId) ?? missiles[0] ?? null;
  const exhibit = useMemo(() => {
    const dims = roundDims(round, silhouette, variants);
    const spec = specFor(round?.missile_id ?? system.system_id, silhouette, round?.airframe ? [round.airframe] : []);
    const airframe = resolveAirframe(spec, dims.lengthM, dims.diameterM);
    // Slice S11: every drawn number carries the id it rests on (claim, source) or says it is estimated.
    const measurements = exhibitMeasurements(round, dims, airframe);
    const labelFor = (key: ExhibitMeasurement["key"]) => {
      const m = measurements.find((x) => x.key === key);
      return m ? measurementLabel(m) : null;
    };
    const lengthLabel = labelFor("length")!;
    const diameterLabel = labelFor("diameter")!;
    const span = measurements.find((x) => x.key === "fin_span") ?? null;
    const spanLabel = span ? measurementLabel(span) : null;
    return { dims, spec, airframe, lengthLabel, diameterLabel, spanLabel, spanM: span?.metres ?? null, measurements, features: describeAirframe(spec), unpublished: round?.airframe_unpublished ?? null };
  }, [round, silhouette, variants, system.system_id]);
  const [showScale, setShowScale] = useState(true);
  const [showContainer, setShowContainer] = useState(false);
  const { reducedMotion } = useMotionPreference();
  const [mode, setMode] = useState<"3d" | "2d">(defaultMode);
  const [webglFailed, setWebglFailed] = useState(false);
  const [explodedExterior, setExplodedExterior] = useState(false);
  const [expandedStage, setExpandedStage] = useState(false);
  const [provenanceOpen, setProvenanceOpen] = useState(false);
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const webglAvailable = useSyncExternalStore(emptySubscribe, getWebglSupport, () => false);
  const [selectedZone, setSelectedZoneState] = useState<string>("guidance");
  // The 3D exhibit highlights a zone only once the visitor has chosen one, so paint reads true at first.
  const [zonePicked, setZonePicked] = useState(false);
  const setSelectedZone = (zone: string) => {
    setSelectedZoneState(zone);
    setZonePicked(true);
  };
  const [resetSignal, setResetSignal] = useState(0);

  const effectiveMode = reducedMotion || !webglAvailable || webglFailed ? "2d" : mode;
  const zones = system.schematic_profile?.zones ?? [];
  const activeZone = zones.find((z) => z.id === selectedZone) ?? zones[0];
  const primary3dAsset = threeDAssets.find((a) => a.asset_id.includes("_3d_")) ?? threeDAssets[0];
  const roundTruthLabel =
    exhibit.spec.confidence === "class_typical"
      ? "Class-Typical Illustration (Procedural)"
      : exhibit.spec.confidence === "documented"
        ? "Documented Exterior Reconstruction"
        : "Photo-Referenced Procedural Exterior";

  useEffect(() => {
    const el = viewerContainerRef.current;
    if (!el) return;
    const onLost = (ev: Event) => {
      ev.preventDefault();
      setWebglFailed(true);
    };
    el.addEventListener("webglcontextlost", onLost, true);
    return () => el.removeEventListener("webglcontextlost", onLost, true);
  }, [effectiveMode]);

  return (
    <section
      aria-label={`${system.name} exterior visualiser`}
      data-theme="stage"
      className="rounded-[4px] border border-line bg-surface p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-[4px] border px-2 py-0.5 font-mono text-xs font-medium ${
              exhibit.spec.confidence === "class_typical"
                ? "border-dashed border-line-strong bg-canvas text-ink-2"
                : "border-accent-line/40 bg-accent-tint text-accent-ink"
            }`}
          >
            {roundTruthLabel}
          </span>
          <span className="font-mono text-xs text-ink-3">
            {primary3dAsset?.licence ?? "CC-BY-4.0"} · Non-Operational
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("2d")}
            aria-pressed={effectiveMode === "2d"}
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
              effectiveMode === "2d"
                ? "border-accent-edge bg-accent-tint font-semibold text-accent-ink"
                : "border-line bg-canvas text-ink-2 hover:border-line-strong"
            }`}
          >
            <Blueprint size={14} weight="bold" aria-hidden="true" />
            <span>2D Profile</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWebglFailed(false);
              setMode("3d");
            }}
            disabled={!webglAvailable || reducedMotion}
            aria-pressed={effectiveMode === "3d"}
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
              effectiveMode === "3d"
                ? "border-accent-edge bg-accent-tint font-semibold text-accent-ink"
                : "border-line bg-canvas text-ink-2 hover:border-line-strong"
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Cube size={14} weight="bold" aria-hidden="true" />
            <span>Launch 3D View</span>
          </button>

          {effectiveMode === "3d" && (
            <>
              <button
                type="button"
                aria-pressed={explodedExterior}
                onClick={() => setExplodedExterior((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
                  explodedExterior
                    ? "border-accent-edge bg-accent-tint text-accent-ink"
                    : "border-line bg-canvas text-ink-2 hover:border-line-strong"
                }`}
              >
                <ArrowsOutLineHorizontal size={14} weight="bold" aria-hidden="true" />
                <span>{explodedExterior ? "Collapse Exterior" : "Explode Exterior"}</span>
              </button>
              <button
                type="button"
                aria-pressed={showScale}
                onClick={() => setShowScale((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
                  showScale ? "border-accent-edge bg-accent-tint text-accent-ink" : "border-line bg-canvas text-ink-2 hover:border-line-strong"
                }`}
              >
                <PersonSimple size={14} weight="bold" aria-hidden="true" />
                <span>Scale figure</span>
              </button>
              {exhibit.spec.launch.container && (
                <button
                  type="button"
                  aria-pressed={showContainer}
                  onClick={() => setShowContainer((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
                    showContainer ? "border-accent-edge bg-accent-tint text-accent-ink" : "border-line bg-canvas text-ink-2 hover:border-line-strong"
                  }`}
                >
                  <Package size={14} weight="bold" aria-hidden="true" />
                  <span>{exhibit.spec.launch.method === "tube" ? "Launch tube" : "Canister"}</span>
                </button>
              )}
              <button
                type="button"
                aria-pressed={expandedStage}
                onClick={() => setExpandedStage((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
                  expandedStage ? "border-accent-edge bg-accent-tint text-accent-ink" : "border-line bg-canvas text-ink-2 hover:border-line-strong"
                }`}
              >
                {expandedStage ? (
                  <ArrowsIn size={14} weight="bold" aria-hidden="true" />
                ) : (
                  <ArrowsOut size={14} weight="bold" aria-hidden="true" />
                )}
                <span>{expandedStage ? "Compact Stage" : "Expand Stage"}</span>
              </button>
              <button
                type="button"
                onClick={() => setResetSignal((n) => n + 1)}
                className="inline-flex items-center gap-1 rounded-[4px] border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-2 hover:border-line-strong hover:text-ink"
              >
                <ArrowsCounterClockwise size={14} weight="bold" aria-hidden="true" />
                <span>Reset Camera</span>
              </button>
            </>
          )}

          {primary3dAsset && (
            <button
              type="button"
              aria-expanded={provenanceOpen}
              onClick={() => setProvenanceOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-[4px] border border-line bg-canvas px-2.5 py-1 font-mono text-xs text-ink-2 hover:border-line-strong hover:text-accent-ink"
            >
              <Info size={14} weight="bold" aria-hidden="true" />
              <span>Model Provenance</span>
            </button>
          )}
        </div>
      </div>

      {missiles.length > 1 && (
        <div role="group" aria-label="Missile type" className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-ink-3">Missile type</span>
          {missiles.map((m) => (
            <button
              key={m.missile_id}
              type="button"
              aria-pressed={m.missile_id === round?.missile_id}
              onClick={() => setRoundId(m.missile_id)}
              className={`rounded-[4px] border px-2.5 py-1 text-[13px] ${
                m.missile_id === round?.missile_id
                  ? "border-accent-edge bg-accent-tint font-semibold text-accent-ink"
                  : "border-line bg-canvas text-ink-2 hover:border-line-strong"
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>
      )}

      {provenanceOpen && primary3dAsset && (
        <div
          role="region"
          aria-label="3D Asset Provenance and Scope Limits"
          className="mb-3 space-y-1.5 rounded-[4px] border border-line bg-canvas p-3.5 text-sm leading-relaxed text-ink-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-accent-ink">
            <span>{primary3dAsset.asset_id} · {primary3dAsset.format} ({primary3dAsset.poly_budget})</span>
            <span>Reviewed: {primary3dAsset.last_reviewed_at}</span>
          </div>
          <p>
            <strong className="text-ink">Truth classification: </strong>
            {primary3dAsset.accuracy_label}
          </p>
          <p>
            <strong className="text-ink">Documented exterior features: </strong>
            {primary3dAsset.documented_features}
          </p>
          <p>
            <strong className="text-ink">Excluded / approximated by policy: </strong>
            {primary3dAsset.approximated_features}
          </p>
          <p className="font-mono text-xs text-ink-3">
            References: {primary3dAsset.modelling_references}
          </p>
        </div>
      )}

      {webglFailed && (
        <div
          role="status"
          className="mb-3 flex items-center gap-2 rounded-[4px] border border-accent-line/40 bg-accent-tint px-3 py-2 font-mono text-xs text-accent-ink"
        >
          <WarningCircle size={15} weight="bold" aria-hidden="true" />
          <span>The 3D view stopped (the browser lost its WebGL context), so the 2D schematic is shown.</span>
          <button
            type="button"
            onClick={() => setWebglFailed(false)}
            className="ml-auto rounded-[4px] border border-accent-edge bg-surface px-2.5 py-1 font-sans text-xs font-semibold text-accent-ink hover:bg-accent hover:text-on-accent"
          >
            Try 3D again
          </button>
        </div>
      )}

      {effectiveMode === "3d" ? (
        <div ref={viewerContainerRef} className="space-y-3">
          <ViewerErrorBoundary onFail={() => setWebglFailed(true)}>
            <LazySystem3DScene
              airframe={exhibit.airframe}
              lengthLabel={exhibit.lengthLabel}
              diameterLabel={exhibit.diameterLabel}
              spanLabel={exhibit.spanLabel}
              spanM={exhibit.spanM}
              selectedZone={zonePicked ? selectedZone : ""}
              onSelectZone={setSelectedZone}
              reducedMotion={reducedMotion}
              explodedExterior={explodedExterior}
              showScale={showScale}
              showContainer={showContainer && Boolean(exhibit.spec.launch.container)}
              resetSignal={resetSignal}
              expandedStage={expandedStage}
            />
          </ViewerErrorBoundary>
          <MeasurementList rows={exhibit.measurements} />
          <ExhibitNotes exhibit={exhibit} />
          {zones.length > 0 && (
            <>
              <div className="flex flex-wrap gap-2">
                {zones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedZone(z.id)}
                    className={`rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
                      selectedZone === z.id
                        ? "border-accent-edge bg-accent-tint font-semibold text-accent-ink"
                        : "border-line bg-canvas text-ink-2 hover:border-line-strong"
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
              {activeZone && (
                <div className="rounded-[4px] border border-line bg-canvas p-3.5 text-sm">
                  <p className="font-mono text-xs font-semibold text-ink">{activeZone.label}</p>
                  <p className="mt-1 leading-relaxed text-ink-2">{activeZone.summary}</p>
                  <p className="mt-1 font-mono text-xs text-ink-3">
                    Ref: {activeZone.source_ref} · Internal seekers, warheads &amp; wiring omitted.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <System2DSchematic
            system={system}
            variants={variants}
            profile={{ airframe: exhibit.airframe, name: round?.name ?? system.name, lengthLabel: exhibit.lengthLabel, diameterLabel: exhibit.diameterLabel }}
          />
          <MeasurementList rows={exhibit.measurements} />
          <ExhibitNotes exhibit={exhibit} />
        </div>
      )}
    </section>
  );
}

const BASIS_STYLE: Record<FeatureBasis, string> = {
  cited: "border-line-strong text-ink-2",
  "read from photo": "border-accent-line/50 text-accent-ink",
  "class-typical": "border-dashed border-line-strong text-ink-3",
};

/** Slice S11: the measuring tool's text form: each number with its basis, cited or not. */
function MeasurementList({ rows }: { rows: ExhibitMeasurement[] }) {
  return (
    <div className="rounded-[4px] border border-line bg-canvas p-3.5">
      <p className="font-mono text-xs font-semibold text-ink">Measurements</p>
      <dl className="mt-2 divide-y divide-line" aria-label="Exhibit measurements and their basis">
        {rows.map((r) => (
          <div key={r.key} data-measure={r.key} className="grid grid-cols-1 gap-0.5 py-1.5 sm:grid-cols-[11rem_1fr]">
            <dt className="text-xs text-ink-3">{r.label}</dt>
            <dd className="text-sm text-ink">
              <span className="font-semibold tabular-nums">{r.value}</span>
              <span className={`ml-2 text-xs ${r.basisKind === "cited" ? "text-ink-2" : "text-accent-ink"}`}>{r.basis}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

type Exhibit = {
  dims: ReturnType<typeof roundDims>;
  spec: ReturnType<typeof specFor>;
  features: ReturnType<typeof describeAirframe>;
  /** Slice S2: why no researched exterior is published for this round. */
  unpublished: { reason: string; checked_on: string } | null;
};

/** What the exhibit shows and how each part of it is known: the text alternative to the 3D view. */
function ExhibitNotes({ exhibit }: { exhibit: Exhibit }) {
  const { dims, spec, features } = exhibit;
  const name = dims.missileName ?? "this system's round";
  const lead = !dims.lengthDocumented
    ? `Procedural exterior of the ${name} with class-typical proportions: no length is documented for it.`
    : `Procedural exterior of the ${name}: ${dims.lengthM.toFixed(2)} m long (cited)${
        dims.diameterDocumented ? `, ${Math.round(dims.diameterM * 1000)} mm in diameter (cited)` : ", with an estimated diameter because none is documented"
      }${dims.stages === 2 ? ", two stages" : ""}.`;
  const shape =
    spec.confidence === "class_typical"
      ? exhibit.unpublished
        ? `Its shape is class-typical, not this round's: ${exhibit.unpublished.reason} (checked ${exhibit.unpublished.checked_on}).`
        : "Its shape is class-typical: no researched configuration is recorded for this round yet."
      : spec.confidence === "photo_read"
        ? "Its configuration is read from the rights-cleared photographs listed below; exact planform proportions are approximate."
        : "Its configuration follows the sources listed below; exact planform proportions are approximate.";
  const refs = spec.basis.filter((b, i, all) => all.findIndex((x) => x.ref === b.ref) === i);
  return (
    <div className="space-y-2.5">
      <p className="text-[13px] leading-relaxed text-ink-2">
        {lead} {shape} It is a procedural model, not a scan or CAD drawing; nothing inside the airframe is shown.
      </p>
      <ul aria-label="Exterior features" className="grid gap-1.5 sm:grid-cols-2">
        {features.map((f, i) => (
          <li key={i} className="flex items-start justify-between gap-3 rounded-[4px] border border-line bg-canvas px-3 py-2 text-[13px] text-ink">
            <span>{f.text}</span>
            <span className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-xs ${BASIS_STYLE[f.basis]}`}>{f.basis}</span>
          </li>
        ))}
      </ul>
      {spec.note && <p className="text-[13px] leading-relaxed text-ink-3">{spec.note}</p>}
      {refs.length > 0 && (
        <p className="text-[13px] leading-relaxed text-ink-3">
          Configuration basis:{" "}
          {refs.map((b, i) => (
            <React.Fragment key={b.ref}>
              {i > 0 && "; "}
              {b.url && sanitizeExternalUrl(b.url) ? (
                <a href={sanitizeExternalUrl(b.url)!} className="underline decoration-line-strong underline-offset-2 hover:text-accent-ink" rel="noopener noreferrer" target="_blank">
                  {b.title ?? b.ref}
                </a>
              ) : (
                (b.title ?? b.ref)
              )}
              {b.kind === "photo" ? " (photograph)" : ""}
            </React.Fragment>
          ))}
        </p>
      )}
    </div>
  );
}
