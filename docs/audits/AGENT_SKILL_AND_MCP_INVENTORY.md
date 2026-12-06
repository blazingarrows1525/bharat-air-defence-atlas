# Agent skill, MCP and tool inventory (next phase after F14)

- **Date:** 6 December 2026
- **Agent:** Claude Code (desktop app, Code tab), Windows 11, Git Bash + PowerShell
- **Branch:** `feat/next-phase-audit-f15` off `main` `8129390`
- No credentials, tokens or environment values were read or recorded. `.env.example` exists; no `.env` was opened.

| Capability | Available | Relevant task | Used this phase | Limitations |
|---|---|---|---|---|
| Local shell (Git Bash, PowerShell), Node 25.2.1, pnpm 9.15.9 | Yes | Validator, typecheck, lint, Vitest, build, Playwright, audit | Yes | `package.json` engines ask for Node `>=24 <26`; 25.2.1 is inside the range |
| Git (read + local branch) | Yes | Baseline, branch, diff | Yes | No commit, push, merge or force operations without the owner's say-so |
| GitHub CLI / connector | `gh` on PATH (not used for writes) | PR #10 metadata | Read only (`git log` on `main` already shows the merge) | No PR or comment created this phase |
| Vercel connector (MCP) | Yes | Deployment parity (§3) | Yes: `list_deployments`, `get_deployment` on the production alias | Read only; no deploy, promote or env change |
| Claude in Chrome (user's Chrome) | Listed, deferred | Live-site screenshots | Not used | The user's real browser; local Playwright covers screenshots |
| Built-in browser pane (`mcp__Claude_Browser__*`) | Yes | Local dev-server preview | Not needed this phase | Local pages only in this session |
| Playwright 1.65.1 + local Chrome | Yes | E2E, route crawl, screenshots, axe | Yes | Uses installed Chrome at `C:\Program Files\Google\Chrome`; no browser download performed |
| `@axe-core/playwright` 4.14.1 | Yes | WCAG 2.2 AA sweeps | Yes, via the existing specs | Automated checks only |
| Context7 docs MCP | Yes | Version-matched Next/React/Three/R3F docs | Only where an API was in doubt | — |
| Skills: `frontend-design`, `design-taste-frontend`, `industrial-brutalist-ui`, `qt-ui-design` | Yes | Visual direction | Loaded earlier in the session; the project's own art direction (`docs/design/ART_DIRECTION.md`) takes precedence | Skill defaults (e.g. banned serif, font picks) are overridden by the established Open Folio identity |
| Skills: `accessibility-engineering`, `web-design-guidelines`, `performance-optimization`, `browser-testing-with-devtools`, `playwright-cli` | Yes | QA, a11y, perf | Guidance only | — |
| Skill: `hawkscan` (DAST) | Installed; Docker present, `HAWK_API_KEY` not set | Security scan | Not run | Needs a StackHawk API key the project does not have; recorded as not performed |
| Figma MCP | Installed, needs sign-in | Design files | Not used | No connected Figma file exists for this project |
| Sub-agents | Supported | Bounded parallel audit | Not used | The user did not ask for sub-agents; work done inline |
| Datadog, Sentry, Honeycomb, Langfuse etc. | Installed plugins | Observability | Not used | Not part of this project's stack |

## Repository agent configuration

- `.claude/launch.json` exists (dev-server preview config). No repo `CLAUDE.md`, `AGENTS.md` or `.mcp.json`.
- User-level `~/.claude/CLAUDE.md` only defines the `/graphify` trigger; not relevant here.
