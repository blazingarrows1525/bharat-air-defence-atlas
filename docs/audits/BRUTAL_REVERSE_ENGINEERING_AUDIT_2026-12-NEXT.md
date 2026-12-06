# Brutal audit — next phase after F14

- **Date:** 6 December 2026
- **Baseline audited:** `main` `8129390` (PR #10 merge), clean tree; work on `feat/next-phase-audit-f15` (not committed)
- **Method:** Git and Vercel API checks; full command baseline; Playwright route crawl of 37 routes × 3 widths on the local production build; contact-sheet review; source reading of the playback, dossier, 3D and simulator code.
- **Companion files:** [DEFECT_REGISTER_NEXT.csv](./DEFECT_REGISTER_NEXT.csv), [FEATURE_TEST_MATRIX_NEXT.csv](./FEATURE_TEST_MATRIX_NEXT.csv), [ROUTE_VISUAL_MATRIX_NEXT.csv](./ROUTE_VISUAL_MATRIX_NEXT.csv), [AGENT_SKILL_AND_MCP_INVENTORY.md](./AGENT_SKILL_AND_MCP_INVENTORY.md), [BASELINE_NEXT_PHASE_REPORT.md](../qa/BASELINE_NEXT_PHASE_REPORT.md), [FRONTEND_NEXT_PHASE_DIRECTION.md](../design/FRONTEND_NEXT_PHASE_DIRECTION.md)

## 1. Verdict in one paragraph

F14 is real: it is merged, it is what production serves, and its reported test numbers reproduce exactly (Vitest 200/200; Playwright 73 passed / 19 skipped / 0 failed). The route crawl found **no** functional failure on any route at any width — no errors, overflow, broken images, extra H1s, unnamed buttons or dead `#` links — and no evidence badge drawn over a photograph. What remains is quality, not breakage: on phones the object was not in the first screen of a dossier or the homepage; dossiers still carried ~40 visible text nodes under 12 px; several research pages are 26,000–36,000 px tall on a phone; three playback edge cases (clip end, recording failure, a never-mounted status line) were unhandled; the 3D exhibit rendered off screen and could not recover from a lost WebGL context without a reload; and two documents said F14 was unmerged and undeployed. None of the findings is P0 or P1.

## 2. What F14 claimed vs what is true

| F14 claim | Verified | Note |
|---|---|---|
| Not committed / merged / deployed (report header) | **False now** | Merged `8129390`; production `dpl_Dgj8ckp79SF48s5iYs6H2P6ZX964`; alias verified. Corrected (NP-01). |
| Global playback coordinator across YouTube, Commons, museum, simulator | True | One singleton (`media-playback.ts`), one hook. Gaps at clip end and recording failure fixed (NP-02, NP-03). |
| "Commons `<video>` pauses" | Inaccurate wording | The element is unmounted, which stops it; report corrected. |
| "`youtube-embed`" kind | Inaccurate | Code uses `youtube-iframe`; report corrected. |
| 16/16 playback checks | True | 8 tests × 2 projects. Now 11 × 2. |
| Six scenery environments, settled cover | True | Cover now also raises a deterministic dust puff with a written disclosure (NP-12). |
| Exact-round vs system-level audio | True | 4 exact-round, 4 system-level, 1 music, 2 unverified — matches seed. |
| No scans/CAD claimed; honest truth labels | True | Three truth classes; class-typical fallback for 4 missile types with no airframe record (NP-17). |
| Vitest 200/200; Playwright 73/19/0; audit 0 high | True | Reproduced on `8129390`. |

## 3. Findings by severity

- **P0:** none.
- **P1:** none. (Playback conflicts — two players audible at once — were not reproducible; the gaps found leave a slot held, not two sounds playing.)
- **P2:** NP-01 stale docs; NP-02 clip end holds slot; NP-03 failed recording holds slot / status never shown; NP-04 variant history; NP-05 object below the fold on phones; NP-06 sub-12 px text; NP-09 off-screen rendering; NP-10 no in-place WebGL recovery; NP-13 very long pages on phones.
- **P3:** NP-07 chip over thumbnails; NP-08 raw codes in labels; NP-11 counts without cut-off; NP-12 cover impact; NP-14 catalogue filters on phones; NP-15 name-based default scenery; NP-16 no finish-level evidence records; NP-17 four types without airframes; NP-18 one low advisory; NP-20 simulator land launchers are low-detail box models.

## 4. What was deliberately not done

- **No new 3D assets.** No licensed museum scan or manufacturer model has been found; no GLB was downloaded, rehosted or added.
- **No camouflage or finish invention.** Finishes stay tied to `airframes.json` photo bases or the labelled neutral finish. A finish-level evidence schema needs research and a separate data release (NP-16).
- **No data or release changes.** No file under `data/seed/` or any release manifest was modified; frozen checksums untouched.
- **No new sound recordings.** None were sourced; attribution unchanged.
- **Simulator not paused off screen**, because its clock drives the synchronised original recording.
- **No live-site screenshots**; all screenshots are of the local build. The live site was checked by HTTP and the Vercel API.
- **No DAST scan** (no StackHawk key), no Firefox/WebKit runs, no Lighthouse/Web Vitals re-measurement this phase.
- **No commit, push, PR or deployment.**

## 5. Results after the changes

See section 5 of [BASELINE_NEXT_PHASE_REPORT.md](../qa/BASELINE_NEXT_PHASE_REPORT.md) for the after-run figures and [ROUTE_VISUAL_MATRIX_NEXT.csv](./ROUTE_VISUAL_MATRIX_NEXT.csv) for per-route before/after heights and small-text counts.
