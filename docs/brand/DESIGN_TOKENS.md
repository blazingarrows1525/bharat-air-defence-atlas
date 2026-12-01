# Design Tokens: "Bharat Titanium / Museum Light" (Proposal, not yet implemented)

- **Status:** APPROVED by the owner on 2026-11-30 and IMPLEMENTED in Slice F2.
  - Runtime tokens are defined in `apps/web/src/app/globals.css` under `[data-theme="museum"]` and `[data-theme="stage"]`.
  - Contrast is enforced by `apps/web/tests/unit/design-tokens.test.ts`.
  - Final values differ from section 2 where the tests required it: museum `accent-ink`/`accent-line` is `#9A4D0B` (≥4.98 on all museum surfaces), and stage `line-strong` is `#6A88A2`.
  - Pages still on the legacy dark theme: none. Since Slice F3 (2026-11-30), `<html data-theme="museum">` applies Museum Light to every route, and `stage` is used for the header, footer, exhibits and diagrams.
  - Museum Light is also the `:root` default. The legacy dark graphite fallback was removed in Slice F10.
- **Date:** 2026-11-30
- **Source:** master specification section 4.1 candidate palette, validated below.
- **Method:** WCAG 2.x relative-luminance contrast, computed with a Node script (formula from WCAG 2.2 SC 1.4.3 / 1.4.11). The ratios are computed values, not estimates.

## 1. Candidate palette and measured contrast

| Pair (text/mark on background) | Ratio | Normal text (≥4.5) | Large text / UI graphics (≥3) |
|---|---:|---|---|
| ink `#12283B` on paper `#F3F0E7` | 13.24 | pass | pass |
| ink on paper-bright `#FBFAF6` | 14.44 | pass | pass |
| navy `#0D3048` on paper | 12.02 | pass | pass |
| **steel `#91A1AE` on paper** | **2.33** | **fail** | **fail** |
| **steel on paper-bright** | **2.54** | **fail** | **fail** |
| steel on midnight `#071A2B` | 6.64 | pass | pass |
| steel on night-surface `#10283B` | 5.70 | pass | pass |
| **saffron `#F28C28` on paper** | **2.15** | **fail** | **fail** |
| **white on saffron** | **2.45** | **fail** | **fail** |
| midnight on saffron | 7.18 | pass | pass |
| ink on saffron | 6.15 | pass | pass |
| saffron on midnight | 7.18 | pass | pass |
| **green `#16845B` on paper** | **4.11** | **fail** | pass |
| green on paper-bright | 4.48 | fail (by 0.02) | pass |
| white on green | 4.68 | pass | pass |
| **copper `#A85F3D` on paper** | **4.22** | **fail** | pass |
| copper on paper-bright | 4.60 | pass | pass |
| white on midnight / navy / night | 17.62 / 13.69 / 15.12 | pass | pass |
| line `#CFD3D0` on paper | 1.33 | n/a (decorative) | **fail as a control boundary** |

## 2. Required adjustments (computed)

| New token | Value | Measured | Use |
|---|---|---|---|
| `--atlas-steel-ink` | `#5F6F7C` | 4.55 on paper, 4.96 on paper-bright | Metadata and labels on light surfaces. Keep `#91A1AE` for dark surfaces only. |
| `--atlas-saffron-ink` | `#A9560C` | 4.58 on paper, 5.00 on paper-bright; white on it 5.22 | Saffron-coloured text and links on light surfaces |
| `--atlas-saffron-mark` | `#C8661A` | 3.43 on paper, 4.51 on midnight | Logo accent and non-text graphics only |
| `--atlas-green-ink` | `#127050` | 5.33 on paper, 5.81 on paper-bright | Green text and selected states on light surfaces |
| `--atlas-saffron` | `#F28C28` (unchanged) | 7.18 with midnight text | CTA fill **with midnight/ink label text only**, never white |
| Control borders | `--atlas-steel-ink` | 4.55 | Input and checkbox boundaries (SC 1.4.11). `--atlas-line` stays decorative. |

## 3. Semantic token layer (proposed names)

`--surface-canvas` (paper), `--surface-raised` (paper-bright), `--surface-stage` (midnight), `--surface-stage-raised` (night), `--text-primary` (ink), `--text-secondary` (steel-ink), `--text-on-stage` (white), `--text-on-stage-muted` (steel), `--accent-cta-bg` (saffron), `--accent-cta-fg` (midnight), `--accent-link` (saffron-ink), `--accent-link-on-stage` (saffron), `--state-selected` (green-ink), `--border-decorative` (line), `--border-control` (steel-ink), `--focus-ring` (saffron-ink on light, saffron on stage).

Evidence-status badges keep icon + text + border (never colour alone). Their colours must be re-derived against `--surface-canvas`; the current values were designed for the dark `#0B1016` canvas. Not yet computed.

## 4. Migration size (measured)

The current UI uses literal hex utilities. Re-theming means converting these to semantic tokens across `apps/web/src`. There must be no partial theme: the spec forbids shipping half-migrated routes. The count is tracked in the baseline report.
