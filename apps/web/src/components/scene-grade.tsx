"use client";

/**
 * P4: the camera grade shared by the launch story and the launch simulator.
 *
 * Real launch footage is read through a lens: the motor flame blooms past its own edge, highlights
 * roll off on a filmic curve, the frame falls off towards the corners and there is a little sensor
 * grain. Only the plume and its flares are bright enough to bloom (luminance threshold), so the
 * airframe, crew and terrain keep their detail.
 *
 * With a composer, three.js no longer tone-maps the scene itself (it renders to a half-float
 * target), so the ACES curve runs here as the last effect, using the renderer's exposure.
 * Callers mount this only on capable devices; it costs a few full-screen passes.
 */
import React from "react";
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";

export type GradeLevel = "full" | "light";

export function SceneGrade({ level, enabled = true }: { level: GradeLevel; enabled?: boolean }) {
  const full = level === "full";
  return (
    <EffectComposer enabled={enabled} multisampling={full ? 4 : 0}>
      <Bloom mipmapBlur luminanceThreshold={1.9} luminanceSmoothing={0.3} intensity={full ? 0.55 : 0.42} radius={full ? 0.62 : 0.5} levels={full ? 7 : 5} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={full ? 0.58 : 0.5} />
      {/* Sensor grain, kept at the threshold of notice so it textures flat sky without shimmering text-like edges. */}
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={full ? 0.06 : 0.04} />
    </EffectComposer>
  );
}
