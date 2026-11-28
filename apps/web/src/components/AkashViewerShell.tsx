"use client";

import React, { Component, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { ArrowsCounterClockwise, Blueprint, Cube, Info, WarningCircle } from "@phosphor-icons/react";
import { AKASH_EXTERIOR_ZONES, Akash2DFallback } from "./Akash2DFallback";
import { useMotionPreference } from "./MotionProvider";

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

const LazyAkash3DViewer = dynamic(() => import("./Akash3DViewer"), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      aria-busy="true"
      className="atlas-grid-bg flex h-[340px] w-full flex-col items-center justify-center gap-3 rounded-[4px] border border-[#263244] bg-[#0B1016] p-6 font-mono text-xs text-[#8FA1B3] sm:h-[380px]"
    >
      <div className="h-12 w-48 rounded-[4px] border border-dashed border-[#3B4C66] bg-[#121923]/80" />
      <span>Initialising interactive 3D exterior scene...</span>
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

export function AkashViewerShell({ defaultMode = "2d" }: { defaultMode?: "3d" | "2d" }) {
  const { reducedMotion } = useMotionPreference();
  const [mode, setMode] = useState<"3d" | "2d">(defaultMode);
  const [webglFailed, setWebglFailed] = useState(false);
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const webglAvailable = useSyncExternalStore(emptySubscribe, getWebglSupport, () => false);
  const [selectedZone, setSelectedZone] = useState<string>("guidance");
  const [resetSignal, setResetSignal] = useState(0);

  const effectiveMode = reducedMotion || !webglAvailable || webglFailed ? "2d" : mode;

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

  const activeZone =
    AKASH_EXTERIOR_ZONES.find((z) => z.id === selectedZone) ?? AKASH_EXTERIOR_ZONES[0]!;

  return (
    <section
      aria-label="Akash exterior visualiser"
      className="rounded-[4px] border border-[#263244] bg-[#121923] p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-2 py-0.5 font-mono text-[11px] font-medium text-[#F3AE5C]">
            Illustrative Exterior Reconstruction
          </span>
          <span className="font-mono text-[11px] text-[#8FA1B3]">CC BY 4.0 · Non-Operational</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("2d")}
            aria-pressed={effectiveMode === "2d"}
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
              effectiveMode === "2d"
                ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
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
                ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Cube size={14} weight="bold" aria-hidden="true" />
            <span>Launch 3D View</span>
          </button>

          {effectiveMode === "3d" && (
            <button
              type="button"
              onClick={() => setResetSignal((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-[4px] border border-[#263244] bg-[#0B1016] px-2.5 py-1 font-mono text-xs text-[#B0BEC5] hover:border-[#3B4C66] hover:text-[#F1F5F9]"
            >
              <ArrowsCounterClockwise size={14} weight="bold" aria-hidden="true" />
              <span>Reset Camera</span>
            </button>
          )}
        </div>
      </div>

      {webglFailed && (
        <div
          role="status"
          className="mb-3 flex items-center gap-2 rounded-[4px] border border-[#F3AE5C]/40 bg-[#2A1F12] px-3 py-2 font-mono text-xs text-[#F3AE5C]"
        >
          <WarningCircle size={15} weight="bold" aria-hidden="true" />
          <span>3D WebGL context interrupted; cleanly fell back to accessible 2D schematic.</span>
        </div>
      )}

      {effectiveMode === "3d" ? (
        <div ref={viewerContainerRef} className="space-y-3">
          <ViewerErrorBoundary onFail={() => setWebglFailed(true)}>
            <LazyAkash3DViewer
              selectedZone={selectedZone}
              onSelectZone={setSelectedZone}
              reducedMotion={reducedMotion}
              resetSignal={resetSignal}
            />
          </ViewerErrorBoundary>
          <div className="flex flex-wrap gap-2">
            {AKASH_EXTERIOR_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedZone(z.id)}
                className={`rounded-[4px] border px-2.5 py-1 font-mono text-xs ${
                  selectedZone === z.id
                    ? "border-[#E08E36] bg-[#E08E36] font-semibold text-[#0B1016]"
                    : "border-[#263244] bg-[#0B1016] text-[#B0BEC5] hover:border-[#3B4C66]"
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Akash2DFallback selectedZone={selectedZone} onSelectZone={setSelectedZone} />
      )}

      <div className="mt-3 rounded-[4px] border border-[#263244] bg-[#0B1016] p-3.5">
        <div className="flex items-start gap-2.5">
          <Info size={16} weight="bold" className="mt-0.5 shrink-0 text-[#F3AE5C]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold text-[#F1F5F9]">
              {activeZone.label}
            </p>
            <p className="text-xs leading-relaxed text-[#B0BEC5]">{activeZone.summary}</p>
            <p className="font-mono text-[11px] text-[#8FA1B3]">
              Provenance: {activeZone.sourceRef} · Exact airframe cross-section and internals omitted by policy.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
