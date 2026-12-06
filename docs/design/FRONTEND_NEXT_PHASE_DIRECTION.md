# Frontend next-phase direction (after F14)

- **Date:** 6 December 2026
- **Builds on:** [FRONTEND_VISUAL_DIRECTION_2026-12.md](./FRONTEND_VISUAL_DIRECTION_2026-12.md), [ROUTE_DESIGN_SPEC.md](./ROUTE_DESIGN_SPEC.md), [ART_DIRECTION.md](./ART_DIRECTION.md)
- **Evidence:** [BRUTAL_REVERSE_ENGINEERING_AUDIT_2026-12-NEXT.md](../audits/BRUTAL_REVERSE_ENGINEERING_AUDIT_2026-12-NEXT.md), `reports/route-audit/{before,after}/`

## What stays

The identity is settled and this phase does not reopen it: **Indian Aerospace Archival Folio & Night Exhibition Stage**.

- Museum Light paper (`--t-canvas` `#F3F0E7`) for reading; Midnight Stage (`#071A2B`) only for the 3D stage, Film Room, simulator and header/footer bands.
- Space Grotesk display, IBM Plex Sans body, IBM Plex Mono for identifiers. No new typefaces.
- Saffron accent for the single primary action per view; `accent-ink` for accent-coloured text on paper.
- Open Folio mark (`BrandMark.tsx`) unchanged. No State Emblem, service crests or official seals.
- All colour through semantic tokens; `colour-literal-guard.test.ts` keeps raw hex out of components.

## What changes in this phase, and why

| Decision | Reason (measured) | Where |
|---|---|---|
| No visible text below 12 px outside the logo lock-up | The baseline crawl counted visible text nodes under 12 px on most routes; 67 `text-[10px]`/`text-[11px]` classes in 19 files were the source | All components except `BrandMark.tsx` |
| Labels about a photograph live in its caption, never on top of it | A "Photo/Video" chip sat over the top-left of every family-gallery thumbnail | `MissileFamilyExhibit.tsx` |
| Every evidence strip states its data cut-off | The homepage counts had no date; a reader could not tell how current they were | Homepage evidence strip |
| A variant choice is a history entry | Variant changes used `replaceState`, so Back skipped them and a reader could not return to the previous variant | `SystemDossierClient.tsx` |
| The 3D stage idles when off screen | The turntable kept the GPU busy while the reader scrolled the rest of a dossier | `System3DScene.tsx` |
| A lost WebGL context can be retried in place | The exhibit fell back to 2D with no way back except reloading | `System3DViewerShell.tsx` |
| Simulator canister cover shows an illustrative dust puff where it lands, with a written disclosure | F14 settled the cover but the impact had no visual cue; the scenery note did not mention the cover at all | `LaunchSimulatorScene.tsx`, `LaunchSimulator.tsx` |

## Rules for later slices

1. One primary action per hero; secondary actions as quiet buttons or text links.
2. A route gets its own layout grammar (see ROUTE_DESIGN_SPEC); do not fall back to a uniform card grid.
3. Badges never cover a photographed object. Put type, role and credit in the caption strip.
4. Long scholarly routes (sources, timeline, media) use contents navigation, filters and progressive disclosure, not truncation of provenance.
5. Motion answers an action (open, select, launch). No ambient decoration; respect `prefers-reduced-motion`.
6. Exhibit finishes come from cited photographs (`airframes.json` `basis[].part === "paint"`); otherwise a neutral museum finish, labelled as such.
