# Data release v1.6.0 (`rel_2026_12_v14_s7`)

- **Date:** 7 December 2026 (cut-off 2026-12-07; frozen 2026-12-07)
- **Branch:** `feat/data-release-v1-6-0` (from `main` `313ccec`)
- **Closes:** the "freeze a new data release" item left open by S6 and S7, and R-14 (two HQ-9 photographs titled as missiles).

## What the release covers

It collects the data added in realism slices S1 to S7 since v1.5.0 (`rel_2026_12_v13_f12`, frozen 2026-12-03):

| Dataset | v1.5.0 | v1.6.0 | Change |
|---|---|---|---|
| Sources | 236 | 245 | +2 (S6 recordings), +7 (S7 photographs) |
| Media assets | 103 | 112 | the same 9 |
| Launch recordings | 11 | 13 | S-400 (Kavkaz 2020), Patriot (Artemis Strike 2017) |
| Media records corrected (R-14) | — | 2 | `med_hq9_missiles_2017` and `med_hq9b_2025` retitled: both photographs show wheeled launcher vehicles with sealed canisters raised, not bare missiles (checked against the Commons images on 2026-12-07); `depicts` changed from missile to launcher |
| Claims, systems, variants, timeline, missile types | unchanged | unchanged | none |

It also includes three new seed files read by the site. They are not separate downloads, which is why `schema_version` moves to 1.13.0:

- `service_finishes.json` (S1);
- `launchers.json` (S3);
- the `not_published` list in `airframes.json` (S2).

## Freeze

- The manifest `data/seed/release_manifests/rel_2026_12_v14_s7.json` was written by `pnpm release:freeze`. It covers 36 files (12 datasets × JSON, CSV and JSONL), and every download matches the current data.
- **Date:** the tool stamps the UTC date (2026-12-06). `frozen_at` was set to 2026-12-07 so it matches the release cut-off and the S7 access dates, which are in Indian Standard Time. `manifest_sha256` covers only the file list and its checksums, so the date change does not affect it.
- **Older releases are unchanged:** no earlier manifest or release record was edited. v1.5.0 to v1.2.0 keep their published digests and keep reporting that their `sources`, `media` and `coverage` downloads changed after publication.

## Verification

- **Seed validator:** passes. It rejects a release with no frozen checksums; this release has them.
- **Unit and integration tests (Vitest):** 261/261. The integration tests now check four things:
  - v1.6.0 is the latest release, frozen 2026-12-07;
  - every v1.6.0 download matches;
  - v1.5.0 still reports exactly `coverage`, `media` and `sources` as changed;
  - there are now 14 releases and 13 release diffs.
- **End-to-end:** the e2e specs and the route-audit list open `/datasets/rel_2026_12_v14_s7`.
