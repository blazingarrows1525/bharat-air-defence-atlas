# Repository and Environment Audit (`REPO_AUDIT.md`)

- **Owner:** Principal Software Architect / Integrator
- **Version:** 1.0.0
- **Status:** Approved Baseline (Phase 0 Gate Passed)
- **Last Updated:** 2026-11-28
- **Dependencies:** None (Phase 0 entry document)

---

## 1. Purpose

Record the verified initial state of the workspace `c:\Users\ASUS\Desktop\indian SAMs` before any architectural decisions, source ingestion, or application code are introduced (Master Prompt Section 13 Phase 0 and Section 22 Step 1).

## 2. Observed Workspace Baseline

- **Working directory:** `c:\Users\ASUS\Desktop\indian SAMs`
- **Initial git status:** Not a Git repository prior to initialization (`fatal: not a git repository`).
- **Pre-existing files:**
  - `.vscode/settings.json` (`{ "r.lsp.promptToInstall": false }`, 40 bytes) — preserved untouched on disk and excluded from shared commits via `.gitignore`.
- **Pre-existing application code or test suites:** None. This is a greenfield project.

## 3. Verified Host Environment Inventory (2026-11-28)

| Tool / Runtime | Observed Version / State | Verification Command | Notes & Constraints |
|---|---|---|---|
| OS / Shell | Windows (Windows PowerShell 5.1) | `Run` environment check | PowerShell 5.1 does not support `&&`; scripts and runbooks must use `;` / `$LASTEXITCODE` checks or cross-platform Node/Python runners. |
| Git | `2.54.0.windows.1` | `git --version` | Local repo initialized on `main`; remote `https://github.com/blazingarrows1525/bharat-air-defence-atlas` created and connected. |
| GitHub CLI (`gh`) | `2.83.1` | `gh auth status` | Authenticated to `github.com` as `blazingarrows1525` (`Harsh Trivedi`). |
| Node.js / npm / pnpm | `v25.2.1` / `11.17.0` / `9.15.9` | `node --version`, `npm --version`, `pnpm --version` | Meets Next.js 16 engine requirement (`node >=20.9.0`). Built-in `node:sqlite` (`DatabaseSync` with SQLite `3.40.1` / FTS5) works natively without C++ build tools. |
| Python / `uv` | `3.10.11` / `0.11.17` | `python --version`, `uv --version` | Host Python is `3.10.11`. Note: latest PyPI `fastapi@0.165.0` and `sqlalchemy@2.1.9` require `Python >=3.11`; `uv` can provision Python 3.12+ if Python backend services are used in later phases. |
| Docker | CLI `29.9.3` (daemon stopped) | `docker version` | `dockerDesktopLinuxEngine` named pipe unreachable at audit time; local dev/CI must not block on a running Docker daemon for Release 0–1. |
| Google Chrome | Installed | `Test-Path "C:\Program Files\Google\Chrome\Application\chrome.exe"` | Available for Playwright / DevTools browser verification. |
| Local AI runtimes | `ollama.exe` (`0.40.14`), `claude.ps1` | `Get-Command ollama,claude` | `ollama list` failed to start server (`Unable to init instance: Unspecified error`). No `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GEMINI_API_KEY` set in OS environment variables. |

## 4. Known Baseline Risks and Defects

1. **No running PostgreSQL or Docker daemon locally:** Selecting PostgreSQL as a hard local prerequisite for Release 0–1 would block clean-clone verification unless paired with an embedded SQLite/FTS5 repository adapter or managed/Dockerized staging DB.
2. **Python `3.10.11` vs modern Python package floor (`>=3.11`):** Running `fastapi@0.165.0` directly on system Python 3.10 fails; any Python ingestion/RAG service must pin `uv` Python `>=3.12`.
3. **No live external LLM keys in host env:** The AI research assistant in Release 1–3 must enforce a provider-independent interface with a deterministic, fail-closed extractive citation baseline when no external model key is configured.
4. **TypeScript `latest` (`7.0.2`) compatibility gap:** `eslint-config-next@16.4.6` pulls `typescript-eslint@8.56.0`, whose peer dependency requires `typescript >=4.8.4 <6.0.0`. Installing `typescript@latest` blindly would break ESLint peer resolution.

## 5. Phase 0 Gate Decision

- **Gate status:** **PASS** — Environment capabilities, constraints, and compatibility traps are verified and documented prior to dependency selection and code generation.
