# P2-7 report: quality tiers

- **Date:** 10 December 2026
- **Branch:** `feat/p2-7-quality-tiers`
- **Plan target:** Ultra at least 60 fps on the desktop build; Standard at least 30 fps under phone emulation; automatic step-down still works.

## What changed

**Tiers as data.** `apps/web/src/domain/quality-tier.ts` holds one table that the scene reads for every setting.

| Setting | Standard | Cinematic | Ultra (new) |
|---|---|---|---|
| Bloom, depth of field, motion blur, heat haze | off | on | on |
| Photographed sky and ground | 2K | 4K on a canvas 1024 px or wider | 4K on any canvas |
| Sun shadow map | 1024 px | 2048 px | 4096 px, soft (PCF radius 4) |
| Pixel ratio | 1-1.25 | 1-2 | 1.5-2 (supersampled) |
| Anti-aliasing (MSAA) | 4x | 4x | 8x |
| Smoke trail puffs | 60/s, max 6,000 | 140/s, max 14,000 | 220/s, max 24,000 |
| Vegetation | 40% | 100% | 160% |

**Who gets Ultra.**
- Ultra is offered only on desktop-class devices: a fine pointer, more than four cores and a window at least 1024 px wide. Phones never see the button.
- Cinematic stays the desktop default; Ultra is opt-in.

**Step-down.**
- When the frame-rate monitor reports a decline, the stage drops one tier (Ultra to Cinematic to Standard), not straight to Standard.
- It says which tier it switched to.

**Fix found on the way.** Smoke, dust, burst and spray point sizes were computed in CSS pixels but drawn in device pixels. On a high-density screen (pixel ratio 2) the smoke drew at half its size; in Ultra (1.5x) the trail looked thin and beaded. Point sizes now scale with the pixel ratio, so every tier and screen draws the same smoke.

## Checks

| Check | Result |
|---|---|
| Unit tests (`tests/unit/p2-7-quality-tiers.test.ts`, 4, in the full suite) | 339 of 340 in the full run; the one failure (`slice5-fixtures`, PDF quarantine worker) passed 5 of 5 when rerun alone. It is unrelated to graphics and timed out while the frame-rate probe ran alongside it. |
| Browser test (`tests/e2e/p2-7-quality-tiers.spec.ts`: Ultra on desktop only; step-down Ultra, Cinematic, Standard, then stays) | passed, desktop and phone |
| Full browser suite | 183 of 183 passed |
| Type check, lint, production build | clean |

**Frame rate** (Akash, RTX 3060 laptop GPU, average over an 8 s launch):

| Run | Standard | Cinematic | Ultra |
|---|---|---|---|
| Desktop (1440 x 900) | 287.1 fps | 274.1 fps | 245.2 fps |
| Phone | 283.4 fps | 270.5 fps | not offered |
| Phone, CPU 4x | 37.7 fps | 26.1 fps, then stepped down to Standard as designed | not offered |

- Ultra is well above 60 fps on this desktop.
- Standard under phone emulation met 30 fps in three runs out of four: 47.6, 43.3 and 37.7 fps alone, but 29.8 fps once while another browser test ran beside it. Its margin is thinner than before the pixel-ratio fix, since larger puffs on a 2.75x phone screen cost more fill.
- Real phones are not measured; this GPU is far faster than a phone's, so the emulation tests CPU cost only.

Evidence: `reports/p2-7/cinematic-left-ultra-right.jpg` shows the same three moments at Cinematic (left) and Ultra (right).
