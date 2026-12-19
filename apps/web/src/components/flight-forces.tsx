"use client";

import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { arrowScale, type StoryForces } from "@/domain/launch-story";

/**
 * P3: the forces on a round in flight, drawn where they act: thrust along the body, drag against
 * the airflow, weight straight down, each scaled by the square root of its ratio to the weight so
 * all three stay legible. Above Mach 1 a translucent cone opens from the nose at the Mach angle
 * (sin mu = 1 / M). The values come from the flight model, so the picture is an explanation of the
 * model, not of any test. Colours are stage artwork, a documented exception in
 * tests/unit/colour-literal-guard.test.ts.
 */
export const FORCE_COLOURS = { thrust: "#ffb547", drag: "#b6a4ff", weight: "#e9edf5" } as const;

export interface ForceRig {
  group: THREE.Group;
  thrust: THREE.Group;
  drag: THREE.Group;
  weight: THREE.Group;
  mach: THREE.Mesh;
  materials: THREE.MeshBasicMaterial[];
  machMaterial: THREE.MeshBasicMaterial;
}

function arrow(colour: string, materials: THREE.MeshBasicMaterial[]): THREE.Group {
  const mat = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  materials.push(mat);
  const g = new THREE.Group();
  // A unit-length arrow along +Y (shaft to 0.82, head to 1); x and z carry the thickness, so an
  // arrow's width stays the same however long its force makes it.
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.82, 10).translate(0, 0.41, 0), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.18, 14).translate(0, 0.91, 0), mat);
  g.add(shaft, head);
  return g;
}

/** Builds the arrows and the Mach cone once; add `rig.group` to the scene. */
export function useForceRig(): ForceRig {
  const rig = useMemo<ForceRig>(() => {
    const materials: THREE.MeshBasicMaterial[] = [];
    const group = new THREE.Group();
    group.name = "flight-forces";
    const thrust = arrow(FORCE_COLOURS.thrust, materials);
    const drag = arrow(FORCE_COLOURS.drag, materials);
    const weight = arrow(FORCE_COLOURS.weight, materials);
    const machMaterial = new THREE.MeshBasicMaterial({ color: "#cfe0ff", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    // Apex at the origin, opening along -Y (backwards from the nose once +Y is turned onto the
    // body), unit length and unit radius.
    const mach = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 40, 1, true).translate(0, -0.5, 0), machMaterial);
    group.add(thrust, drag, weight, mach);
    group.visible = false;
    return { group, thrust, drag, weight, mach, materials, machMaterial };
  }, []);
  useEffect(
    () => () => {
      rig.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      rig.materials.forEach((m) => m.dispose());
      rig.machMaterial.dispose();
    },
    [rig]
  );
  return rig;
}

export function ForceRigObject({ rig }: { rig: ForceRig }) {
  return <primitive object={rig.group} />;
}

const UP = new THREE.Vector3(0, 1, 0);
const tmpQ = new THREE.Quaternion();
const tmpV = new THREE.Vector3();

export interface ForceFrame {
  /** Where the forces act (the round's centre of mass), world coordinates. */
  centre: THREE.Vector3;
  /** Unit vector along the body, nose forward. */
  body: THREE.Vector3;
  /** Unit vector of the velocity (drag acts against it). */
  velocity: THREE.Vector3;
  /** The round's nose, world coordinates (the Mach cone's apex). */
  nose: THREE.Vector3;
  forces: StoryForces;
  /** Length of an arrow whose force equals the weight, metres. */
  baseLength: number;
  /** Shaft thickness, metres (the head is 2.6 times wider). */
  width: number;
  /** 0..1: fades the whole rig in and out. */
  visibility: number;
}

function place(g: THREE.Group, origin: THREE.Vector3, dir: THREE.Vector3, length: number, width: number) {
  g.visible = length > 0.01;
  if (!g.visible) return;
  g.position.copy(origin);
  g.quaternion.copy(tmpQ.setFromUnitVectors(UP, tmpV.copy(dir).normalize()));
  g.scale.set(width, length, width);
}

/** Updates the rig for one frame. */
export function updateForceRig(rig: ForceRig, f: ForceFrame) {
  const vis = Math.min(1, Math.max(0, f.visibility));
  rig.group.visible = vis > 0.01;
  if (!rig.group.visible) return;
  for (const m of rig.materials) m.opacity = 0.92 * vis;
  const w = f.forces.weightN;
  place(rig.thrust, f.centre, f.body, arrowScale(f.forces.thrustN, w) * f.baseLength, f.width);
  place(rig.drag, f.centre, tmpV.copy(f.velocity).multiplyScalar(-1).clone(), arrowScale(f.forces.dragN, w) * f.baseLength, f.width);
  place(rig.weight, f.centre, new THREE.Vector3(0, -1, 0), f.baseLength, f.width);
  const mu = f.forces.machAngle;
  rig.mach.visible = mu !== null;
  if (mu !== null) {
    const len = f.baseLength * 2.2;
    rig.mach.position.copy(f.nose);
    rig.mach.quaternion.copy(tmpQ.setFromUnitVectors(UP, tmpV.copy(f.body).normalize()));
    rig.mach.scale.set(Math.tan(mu) * len, len, Math.tan(mu) * len);
    rig.machMaterial.opacity = 0.16 * vis;
  }
}
