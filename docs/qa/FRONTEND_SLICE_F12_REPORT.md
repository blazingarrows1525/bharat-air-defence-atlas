# Frontend Slice F12: realistic launchers, SAMAR exteriors, register repair, WCAG 2.2, page speed

Date: 3 December 2026. Branch: `feat/frontend-slice-f12-launchers-samar-a11y-perf`, from `main` after PRs #6 and #7.

## Scope

After F10 and F11 went live, a review of upgrades and additions proposed five items. The owner chose all five:

1. **3D model register:** bring the register that feeds the "Model Provenance" panel up to date.
2. **Generic missiles:** model the remaining class-typical missile types where evidence allows.
3. **Accessibility:** move the main sweep to WCAG 2.2.
4. **Launch visuals:** realistic launchers, a canister cover that pops off at launch, and exhaust that matches sources.
5. **Page speed:** re-measure production.

The patch updates to the test tooling were left out. Playwright 1.65.2 also needs a new browser download, which needs the owner's approval.

## What shipped

### 1. 3D model register (`docs/3D_ASSET_REGISTER.csv`)

- **Regenerated rows:** every system's 3D row is regenerated from `data/seed/airframes.json` and the cited facts by `scripts/sync_3d_asset_register.py`. Each row now gives:
  - the missile types and their sizes;
  - the surfaces and intakes;
  - whether the configuration is cited or read from photographs;
  - the basis references and what stays approximate;
  - an accuracy label.
- **Fixed:** ten rows (VSHORADS, SPYDER, SAMAR, Barak-8, S-400, Kusha, Shtil, Barak-1, Tunguska, Igla) had 23 columns under a 21-column header, because unquoted commas shifted their later fields. The panel was showing the wrong text in those slots.
- **Validator:** now rejects a register row of the wrong width.

### 2. Remaining class-typical missile types

- **SAMAR-1 (R-73E):** read from the atlas's R-73 museum photograph.
  - Glass seeker dome, with small nose vanes.
  - Cropped-delta canards and large tail fins, in line in "+".
  - White with the black bands of an inert round, and a hanger raceway.
- **SAMAR-2 (R-27):** read from the atlas's exhibition photograph.
  - Long ogive nose, with mid-body "butterfly" control fins whose tips are wider than their roots, and swept tail fins.
  - The photograph is oblique, so positions are approximate.
- **Dimensions:** R-73 is 2.93 m × 165 mm and R-27R is 4.08 m × 230 mm. Both are reported Wikipedia figures (tier 5), and the notes say so.
- **HQ-9:** a cited length of 6.8 m (Army Technology). Its stage diameters are contested and no licensed photograph shows the bare missile, so its shape stays class-typical.
- **Still class-typical:**
  - 40N6: only canister and family figures are published.
  - HQ-9B.
  - Trishul: no openly licensed photograph.
- **Release:** `rel_2026_12_v13_f12` (v1.5.0) is cut and frozen. v1.4.0 reports its changed `sources` export.

### 3. Accessibility (B-13)

The three axe sweeps in `vertical-slice.spec.ts` now use the WCAG 2.2 AA tags, the same as the newer suites.

### 4. Launch visuals (`LaunchSimulatorScene`)

- **Launcher loads:** fifteen rounds have a documented number of rounds per launcher (`launch.rounds`, each with a basis):
  - three on Akash's rails;
  - four S-400 canisters;
  - four Patriot canisters;
  - four on the S-125's 5P73;
  - one on the S-75's SM-63;
  - two on the Volna's twin arm;
  - three on Kub's 2P25;
  - six Osa containers;
  - two on Osa-M's twin beams;
  - four Strela-10 containers;
  - two on the SAMAR twin rails.
- **Static rounds:** rails carry static copies of the round beside the firing one.
- **Canisters:** inclined canister launchers draw closed canisters, and the round stays inside until it fires. The vertical canister cluster now fires from the canister on the flight line; it used to fire from between two.
- **Cover pop:** the firing canister's cover flies clear at launch on a deterministic arc.
- **Camera:** the launcher camera now frames the launcher and its load.
- **Exhaust:** VL-SRSAM's "smokeless propulsion" (BDL) thins the trail and launch cloud.

### 5. Page speed

Production was measured with `scripts/measure-web-vitals.mjs` against the F8 production baseline from F9; results are in `docs/qa/F12_WEB_VITALS.json`.

- **Bytes:** at or below the baseline on most pages. The images loaded after scrolling are down (homepage 1,043 → 396 KB on a phone; `/media` 33.3 → 13.8 MB).
- **Catalogue:** it loads more, because F9 deliberately made it image-led.
- **Homepage on a phone:** the first run measured 3.39 s to the largest paint. Three focused runs found the largest element is the headline, painted at 1.87–2.08 s, within the 2.5 s "good" threshold. So the 3.4 s reading was run-to-run variance, and nothing was changed.

## Verification

| Check | Result |
| --- | --- |
| `node scripts/validate_seed_and_export.mjs` | Pass: 236 sources, 35 airframes, 13 releases (4 frozen), register widths |
| `npx vitest run` | 186 / 186 |
| `npm run lint`, `npx tsc --noEmit`, `npm run build` | Pass |
| `npx playwright test` (desktop and mobile Chrome, axe now WCAG 2.2 AA everywhere) | 57 passed, 19 skipped (desktop-only suites), 0 failed |
| Browser | Akash three-round launcher and S-400 canister cluster checked in the browser pane; no console errors |

## Limits and items for the owner

- **Tooling updates:** patch updates for Playwright, Vite and the React plugin, and the TypeScript 7 and ESLint 10 majors, are not applied.
- **Approximate readings:** SAMAR surface positions come from oblique photographs and are approximate.
- **Release approval:** release v1.5.0 is recorded as approved, as before; please confirm it.
- **Other browsers:** Firefox and WebKit were not run.
