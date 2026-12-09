# P2-0 report: asset hosting decision

- **Date:** 9 December 2026
- **Branch:** `feat/p2-0-asset-hosting`
- **Decision:** `docs/adr/ADR-005-large-simulator-assets-in-git.md`

| Measure | Before | After |
|---|---|---|
| Phone, Standard | 9.7 MB | 9.7 MB |
| Phone, Cinematic | 28.1 MB (loaded 4K) | 9.7 MB (2K on canvases under 1024 px) |
| Desktop, Cinematic (default) | 23.4 MB | 23.4 MB |
| Desktop, switch to Standard after opening | 33.1 MB | 33.1 MB (known follow-up) |

- **Raw data:** `reports/p2-0/bytes-before.txt` and `bytes-after.txt`. Cold browser contexts, Akash stage, local production build.
- **New unit test:** `photoResolutionFor` (4K only for Cinematic on a canvas at least 1024 px wide).
- **Also in this commit:**
  - the phase 2 audit and master prompt (`docs/prompts/REALISM_PHASE_2_AUDIT_AND_MASTER_PROMPT_2026-12-09.md`);
  - its evidence frames (`reports/audit-2026-12-09/`).
