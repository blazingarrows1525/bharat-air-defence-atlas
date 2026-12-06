# Media Playback Exclusivity & Phase B Bug-Fix Verification Report (`MEDIA_PLAYBACK_EXCLUSIVITY_REPORT.md`)

- **Date:** 6 December 2026
- **Scope:** Application-wide single-active documentary playback & audio focus invariant (§13), plus critical Phase B correctness, latency, security & register repairs.

---

## 1. Global Single-Player Architecture

All documentary media players and simulator sound engines share the singleton focus coordinator [`mediaPlayback`](../../apps/web/src/application/media-playback.ts) via [`useExclusivePlayback`](../../apps/web/src/components/useExclusivePlayback.ts):

| Consumer Component | Playback Kind | Behaviour When Stolen by Newer Request | Cleanup on Route Leave / Unmount |
|---|---|---|---|
| `MediaItemCard` (YouTube) | `youtube-iframe` | React unmounts `<iframe src="...youtube-nocookie.com/...">`, terminating third-party audio/video immediately and resetting to privacy-safe poster state | Automatic `mediaPlayback.release(id)` via unmount effect |
| `MediaItemCard` (Commons `<video>`) | `native-video` | Unmounts the `<video>` element (playback ends with it) and returns the card to its click-to-load poster; a load error or the clip reaching its end also releases the slot (end-of-clip release added in the next phase) | Unmount cleanup + slot release |
| `MuseumShell` (Trail clip step) | `museum-embed` | Subscribed to `mediaPlayback` -> clears `mountedMediaStepId(null)`, immediately unmounting step `<iframe>`; stepping Previous/Next also calls `unloadStepMedia()` | Unmount cleanup + route-change cleanup |
| `LaunchSimulator` (`Model sound` & `Original recording`) | `simulator-sound` | Derived `sound` mutes immediately (`"off"`) AND subscription resets `soundMode` state cleanly to `"off"` so state and focus never drift; `LaunchRecordingPlayer` `<video>` unmounts | Unmount closes audio/video playback cleanly |

**Zero Pre-Click Requests Invariant Preserved:** Neither YouTube (`youtube-nocookie.com` / `i.ytimg.com`) nor Wikimedia Commons WebM video files load over the network before explicit click or Enter/Space activation (`CSP img-src` excludes `i.ytimg.com`).

---

## 2. Phase B Fixes Applied & Verified

1. **`vertical-slice.spec.ts:353` Timeout Fix (`atlas-service.ts`):** Added deterministic key-validated caching inside `AtlasService.listLiveExportFiles()` + `manifestCache`, dropping `/datasets` -> `/datasets/[releaseId]` SSR navigation latency below the Playwright 5s threshold (`vertical-slice.spec.ts` passes `6/6` across `desktop-chrome` & `mobile-chrome`).
2. **Guided Museum Missiles & Media Verdicts (`museum/page.tsx`, `MuseumShell.tsx`, `media/page.tsx`, `MediaArchiveClient.tsx`):** Wired `loadMissileCatalogue()` into `/museum` (`System3DViewerShell missiles={...}`) and `loadLaunchRecordings()` audio verdicts into `/media` `MediaArchiveClient`.
3. **Lineage Variant Resolution (`lineage/page.tsx`, `LineageExplorerClient.tsx`):** Replaced 8 hardcoded `var_*` system prefix branches with dynamic lookup across canonical `variants`.
4. **Input Validation & External URL Hygiene (`contracts/schemas.ts`, `api/v1/countries/route.ts`, 5 UI files):** Added Zod `CountriesQuerySchema` (`400 VALIDATION_ERROR`), wrapped `quarantine-worker.ts:146` `JSON.parse` in fail-closed `try/catch`, cleaned `101` stale `upl_*` test uploads & added `finally` unlinks in tests, and enforced `sanitizeExternalUrl()` on remaining unguarded external anchors (`conflicts/[conflictId]`, `glossary/[termId]`, `MissileFamilyExhibit`, `OperationalHistoryClient`, `LaunchSimulator`, `System3DViewerShell`).
5. **`PostgresAtlasRepository` Fidelity & Turbopack Fix (`postgres-repository.ts`):** Parsed `competing_claims_side_a_json` / `competing_claims_side_b_json` cleanly in `listSourceConflicts()`, included `slug` / `secondary_taxonomy` / `country_of_origin` in `listVerifiedSystems()`, and fixed `getStorageBackendStatus()` cwd resolution with `/*turbopackIgnore: true*/` (0 Turbopack warnings).
6. **`docs/3d/3D_ASSET_ACQUISITION_REGISTER.csv` Repair:** Fixed 15-column alignment across all 26 rows (eliminating unquoted comma shifts in rows 12–21) and synchronized acquisition status with F11's `open_3d_models.md` survey.

---

## 3. Verified Automated Test & Audio Attribution Results

- **Phase F Round-vs-System Attribution:** Added `isRoundSpecificRecording(recording, missileId)` + exact-round-first sorting in `launch-acoustics.ts`, multi-clip `Clip` selector in `LaunchSimulator.tsx`, explicit `"Exact round named"` vs `"System-level clip"` captioning in `LaunchRecordingPlayer.tsx`, and `(system-level clip; exact round not named in source)` labelling in `MediaItemCard.tsx` across `/media` and `/systems/[slug]`.
- `tsc --noEmit` (`typecheck`): **PASS (`0`)**
- `eslint .` (`lint`): **PASS (`0`)**
- `vitest run` (`26` files): **PASS (`200 / 200`)** (includes `media-playback.test.ts`, `launch-acoustics.test.ts` [`13`], `colour-literal-guard.test.ts` [`2`], and `CountriesQuerySchema` 400 validation)
- `next build`: **PASS (`32/32` static/pre-rendered pages generated cleanly)**
- `playwright test` (`desktop-chrome` + `mobile-chrome`, WCAG 2.2 AA): **PASS (`73 passed, 19 skipped, 0 failed`)** — includes all `16 / 16` `tests/e2e/f14-media-playback.spec.ts` checks verifying YouTube+YouTube exclusion, rapid C-over-B-over-A clicks, native Commons+YouTube mouse & keyboard exclusion, Unload button, navigation stop, failed media load clearing slot + retry, Simulator Original + Model sound exclusion, Museum trail Step 3 embed & step/route exit cleanup, and zero pre-click YouTube/Commons requests.

---

## 4. Next-phase re-verification (6 December 2026, branch `feat/next-phase-audit-f15`)

Re-ran on `main` `8129390` before any change: `f14-media-playback.spec.ts` 8 tests × 2 projects pass (part of the 73 passed / 19 skipped / 0 failed full run). Reading the code against the twelve required behaviours found three gaps, now fixed:

| Gap | Behaviour required | Fix | Test |
|---|---|---|---|
| A Commons clip that played to the end kept the slot and its card stayed "active" | 12. media end releases ownership | `onEnded={playback.release}` on the native `<video>` in `MediaItemCard` | `a native clip that reaches its end gives the slot back` |
| The simulator's original recording that failed to load kept the slot; the Sound control still read "Original recording" | 9. a failed load releases focus | `LaunchRecordingPlayer` takes `onFailed`; `LaunchSimulator` releases the slot, sets Sound to Off and announces "The original recording could not be loaded. Choose it again to retry." | `a simulator recording that fails to load frees the slot and returns the control to Off` |
| Homepage Film Room and Space-key activation were not covered by a test (the code already used the shared coordinator) | 10. keyboard; Film Room uses the same coordinator | none needed | `homepage Film Room clips share the same slot, started with the Space key` |

Not changed, with reasons:
- **Page visibility:** documentary video keeps playing when the tab is hidden, as browsers do by default; stopping a visitor's video because they switched tabs would be surprising. The simulator's model sound already suspends on `visibilitychange` (`useLaunchSound.ts`).
- **YouTube end-of-clip:** the privacy-mode iframe is loaded without the IFrame Player API, so the page cannot observe the end of a YouTube clip; the slot is held until the visitor unloads it, starts another clip or leaves the page.
- No second coordinator was created; `media-playback.ts` is unchanged.
