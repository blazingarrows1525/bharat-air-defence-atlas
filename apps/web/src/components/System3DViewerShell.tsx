"use client";

import React, { Component, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  ArrowsCounterClockwise,
  ArrowsOutLineHorizontal,
  Blueprint,
  Cube,
  Info,
  WarningCircle,
} from "@phosphor-icons/react";
import type { MissileTypeView, SamSystemRecord, ThreeDAssetMetadata, VariantRecord } from "@/domain/types";
import { airframeDims } from "@/domain/exhibit-airframe";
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
      className="atlas-grid-bg flex h-[340px] w-full flex-col items-center justify-center gap-3 rounded-[4px] border border-line bg-canvas p-6 font-mono text-xs text-ink-3 sm:h-[380px]"
    >
      <div className="h-12 w-48 rounded-[4px] border border-dashed border-line-strong bg-surface/80" />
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
    cachedWebglSupport = Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl")
    );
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
  const dims = useMemo(() => airframeDims(missiles, silhouette, variants), [missiles, silhouette, variants]);
  const { reducedMotion } = useMotionPreference();
  const [mode, setMode] = useState<"3d" | "2d">(defaultMode);
  const [webglFailed, setWebglFailed] = useState(false);
  const [explodedExterior, setExplodedExterior] = useState(false);
  const [provenanceOpen, setProvenanceOpen] = useState(false);
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const webglAvailable = useSyncExternalStore(emptySubscribe, getWebglSupport, () => false);
  const [selectedZone, setSelectedZone] = useState<string>("guidance");
  const [resetSignal, setResetSignal] = useState(0);

  const effectiveMode = reducedMotion || !webglAvailable || webglFailed ? "2d" : mode;
  const zones = system.schematic_profile?.zones ?? [];
  const activeZone = zones.find((z) => z.id === selectedZone) ?? zones[0];
  const primary3dAsset = threeDAssets.find((a) => a.asset_id.includes("_3d_")) ?? threeDAssets[0];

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
          <span className="rounded-[4px] border border-accent-line/40 bg-accent-tint px-2 py-0.5 font-mono text-[11px] font-medium text-accent-ink">
            {primary3dAsset?.accuracy_label ?? "Illustrative Exterior Reconstruction"}
          </span>
          <span className="font-mono text-[11px] text-ink-3">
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
                ? "border-accent-edge bg-accent font-semibold text-on-accent"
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
                ? "border-accent-edge bg-accent font-semibold text-on-accent"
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

      {provenanceOpen && primary3dAsset && (
        <div
          role="region"
          aria-label="3D Asset Provenance and Scope Limits"
          className="mb-3 space-y-1.5 rounded-[4px] border border-line bg-canvas p-3.5 text-xs text-ink-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-accent-ink">
            <span>{primary3dAsset.asset_id} · {primary3dAsset.format} ({primary3dAsset.poly_budget})</span>
            <span>Reviewed: {primary3dAsset.last_reviewed_at}</span>
          </div>
          <p>
            <strong className="text-ink">Documented exterior features: </strong>
            {primary3dAsset.documented_features}
          </p>
          <p>
            <strong className="text-ink">Excluded / approximated by policy: </strong>
            {primary3dAsset.approximated_features}
          </p>
          <p className="font-mono text-[11px] text-ink-3">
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
          <span>3D WebGL context interrupted; cleanly fell back to accessible 2D schematic.</span>
        </div>
      )}

      {effectiveMode === "3d" ? (
        <div ref={viewerContainerRef} className="space-y-3">
          <ViewerErrorBoundary onFail={() => setWebglFailed(true)}>
            <LazySystem3DScene
              systemId={system.system_id}
              silhouetteType={silhouette}
              dims={dims}
              selectedZone={selectedZone}
              onSelectZone={setSelectedZone}
              reducedMotion={reducedMotion}
              explodedExterior={explodedExterior}
              resetSignal={resetSignal}
            />
          </ViewerErrorBoundary>
          <p className="text-[13px] leading-relaxed text-ink-3">
            {!dims.lengthDocumented
              ? "Procedural exterior with class-typical proportions: no round of this system has a documented length. Nose, fin and nozzle shapes are generic."
              : `Procedural exterior of the ${dims.missileName}: ${dims.lengthM.toFixed(2)} m long (cited)${
                  dims.diameterDocumented
                    ? `, ${Math.round(dims.diameterM * 1000)} mm in diameter (cited)`
                    : ", with a class-typical diameter because none is documented"
                }${dims.stages === 2 ? ", two stages" : ""}. Nose, fin and nozzle shapes are generic.`}
          </p>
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
                        ? "border-accent-edge bg-accent font-semibold text-on-accent"
                        : "border-line bg-canvas text-ink-2 hover:border-line-strong"
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
              {activeZone && (
                <div className="rounded-[4px] border border-line bg-canvas p-3.5 text-xs">
                  <p className="font-mono font-semibold text-ink">{activeZone.label}</p>
                  <p className="mt-1 leading-relaxed text-ink-2">{activeZone.summary}</p>
                  <p className="mt-1 font-mono text-[11px] text-ink-3">
                    Ref: {activeZone.source_ref} · Internal seekers, warheads &amp; wiring omitted.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <System2DSchematic system={system} variants={variants} />
      )}
    </section>
  );
}
