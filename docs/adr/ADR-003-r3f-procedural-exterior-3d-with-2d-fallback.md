# ADR-003: Procedural Exterior-Only Three.js / R3F 3D Viewer with Mandatory Static 2D Fallback

- **Status:** Accepted
- **Date:** 2026-11-28
- **Owner:** 3D / WebGL Technical Artist & Engineer

## Context

Publicly distributable, legally cleared, geometrically accurate 3D CAD models of Indian SAMs are generally unavailable or copyright-encumbered, and Section 7 strictly prohibits reverse-engineering restricted internals or publishing heavy unoptimized WebGL on initial page load.

## Decision

Build an original, in-house procedural exterior silhouette model in **Three.js `0.187.0` + `@react-three/fiber@9.8.2` + `@react-three/drei@10.7.9`**, dynamically imported (`next/dynamic` with `ssr: false`) on user intent / viewport entry, keeping geometry under `4,000` triangles (`< 45 KB` runtime memory), disposing geometries/materials on unmount, enforcing `OrbitControls` min/max zoom constraints, and pairing it with:
1. Explicit `"Illustrative Exterior Reconstruction (Non-Operational)"` provenance badge (`3D_ASSET_REGISTER.csv`).
2. An instant accessible **2D SVG Technical Profile Fallback** automatically activated under `prefers-reduced-motion: reduce`, low-power/WebGL-disabled contexts, or the user's explicit `"2D Static Mode"` control.

## Alternatives Considered

- **Third-party unverified Sketchfab downloads:** Rejected due to unclear commercial/educational redistribution rights and undocumented geometry provenance.
- **Spline runtime embed:** Rejected due to external runtime dependency weight and reduced bundle control.

## Consequences

- Zero external 3D copyright liability and negligible initial JS critical-path tax.
- Exact airframe diameters/internals are explicitly not fabricated; annotated callouts cover only verified public exterior zones and documented `5,870 mm` reference length.
