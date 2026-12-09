# ADR-005: Large simulator assets stay in git (for now), with budgets

- **Status:** accepted
- **Date:** 9 December 2026
- **Slice:** P2-0 (realism phase 2, `docs/prompts/REALISM_PHASE_2_AUDIT_AND_MASTER_PROMPT_2026-12-09.md`)

## Context

Realism pass 3 added 38 CC0 asset files, 307 MB, under `apps/web/public/simulator/`:

- photographed skies (2K and 4K HDRIs);
- scanned ground (colour, normal and roughness maps).

Phase 2 will add more: skies, vegetation and rock models, vehicle materials, and rocket-motor recordings. The owner asked to scale up. Measured on 9 December 2026:

| Measure | Value |
|---|---|
| `.git` on disk | 287 MB; the large files are stored mostly uncompressed, because HDR and JPEG data do not compress |
| Largest tracked file | 24.5 MB (`grass_ground_nor_gl_4k.jpg`) |
| Production deploy with all 307 MB of assets | READY (PR #29); no server function's file trace includes them |
| Per-visit download, phone, Standard or Cinematic | 9.7 MB (4 files) |
| Per-visit download, desktop, Cinematic (default) | 23.4 MB (4 files) |
| Phone on Cinematic before this slice | 28.1 MB (it loaded 4K) |

## Options considered

1. **Keep assets in git,** marked binary in `.gitattributes`.
   - Simplest, and needs no new account.
   - Costs: every clone and every Vercel build fetches them, and the history only grows.
2. **Git LFS.**
   - Rejected for now. GitHub's free LFS quota is small: about 1 GB of storage and 1 GB of bandwidth a month.
   - Vercel fetches the files on every build, so a few deploys would exhaust the bandwidth.
3. **Vercel Blob or another bucket.**
   - Assets live outside git and the site fetches them by URL.
   - Best at large scale, but it needs the owner's storage account, billing and a token. It also changes the CSP (`connect-src`, `img-src`).
   - Deferred until the owner approves it.

## Decision

Keep simulator assets in git, under these budgets. Re-open this decision when any budget is about to be broken.

| Budget | Limit |
|---|---|
| Total tracked simulator assets | ≤ 1 GB |
| Single file | ≤ 50 MB (GitHub warns above 50 MB, rejects above 100 MB). 8K skies (65–81 MB) stay outside the repository |
| Per-visit download on Standard | ≤ 25 MB |
| Per-visit download on a phone | ≤ 15 MB at any quality |

To meet the phone budget, this slice makes any canvas narrower than 1024 CSS px load 2K at every quality (`photoResolutionFor` in `domain/photo-environment.ts`).

## Consequences

- **Every new asset** is registered (source, licence, size, MD5) and is still downloaded only after the owner approves the list.
- **When tracked assets approach 1 GB,** the next asset slice starts by proposing Option 3 with costs.
- **Known follow-up:** a desktop visitor who switches from Cinematic to Standard after opening the stage downloads both sets once (33.1 MB). Loading could wait until the quality choice settles.
