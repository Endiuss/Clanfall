# Tools the AI agents need

Checked on the producer's PC (DESKTOP, Windows 10, `D:\Clanfall`) on 2026-12-03. "Needed by" is the first
version that blocks without it. Items marked **Andrei** need the producer: an account, a licence, a key or
a decision. Keys go in `.env.local` (git-ignored) or the OS credential store, never in the repo or chat.

## Available now

| Tool | Status | Used for |
| --- | --- | --- |
| Node 24 + npm workspaces | installed | everything |
| Git | installed | branches, hooks, tags |
| Vite 8, TypeScript 7, PixiJS 8 | in `node_modules` | client |
| Vitest, fast-check, Stryker | in `node_modules` | unit, property, mutation gates |
| Playwright 1.63 + Chromium 1243 | installed (pinned on purpose) | e2e, visual, perf |
| Chrome DevTools MCP 1.15 | in `.mcp.json` | interactive profiling by agents |
| tsx | in `node_modules` | `tools/*.ts` scripts (replay, balance, wiki) |
| Docker Desktop | installed | Postgres for 0.15.0, `act` runs |
| Python 3.14 | installed | optional image post-processing scripts |
| Web search (agent side) | available | design research |
| pstack skills, CodeRabbit plugin skills | installed in Claude Code | testing and review workflow |

## Needed from Andrei

| # | What | Why | Needed by | Cost |
| --- | --- | --- | --- | --- |
| 1 | **GitHub repository owner/name** (e.g. `endiuss/clanfall`) and push permission for the agents | Draft PRs, CodeRabbit, tags. Today `origin` is a local bundle file. | next PR (0.2.0) | free |
| 2 | **GitHub CLI** (`winget install GitHub.cli`, then `gh auth login`) | `tools/pr-draft.sh`, `pr-ready.sh` | 0.2.0 PR | free |
| 3 | **CodeRabbit**: install the GitHub app on the repo, and sign in to the CodeRabbit connector in Claude Code (`/mcp`) | Reviews on ready PRs, local `coderabbit:code-review` | 0.2.0 PR | free tier for public repos, paid for private |
| 4 | **nektos/act** (`winget install nektos.act`) | Debug the Actions workflow locally | optional | free |
| 5 | **Hosting**: Cloudflare Pages or Netlify (client previews) and Fly.io or Render (server + Postgres) accounts, linked to the repo | PR previews, staging | 0.14.0 | free tiers to start |
| 6 | **Image generation access** for painted art: an API key for an image model whose terms allow commercial use of outputs (for example OpenAI Images, Stability, or Google Imagen), set as `IMAGE_API_KEY` | AI-assisted tiles, buildings, characters (`tools/assets/generate.ts`) | 0.24.0 (procedural art covers everything before) | pay per image, ~USD 20 to 60 for a full set with retries |
| 7 | **TexturePacker** licence (Pro, CLI use) | Atlas packing per the job spec | 0.24.0 (a free packer fallback exists for placeholders) | about EUR 40 one-off |
| 8 | **Spine** licence (Essential is enough without meshes; Professional for meshes) and the editor installed so the CLI can export | Character animation | 0.25.0 | USD 69 / 379 one-off |
| 9 | **Adobe Animate** (Creative Cloud) only if VFX are authored there; otherwise Pixi particles | VFX sprite sheets | 0.25.0, optional | subscription |
| 10 | **Audio**: a licensed SFX/music library (or commission), or approval to use CC0 packs | Audio pass | 0.25.0 | free to modest |
| 11 | **Analytics provider** (PostHog cloud free tier recommended) project key | Funnels, balance dashboard | 0.28.0 | free tier |
| 12 | **Crash reporting** (Sentry free tier) DSN | Closed beta | 0.30.0 | free tier |
| 13 | **Email or push** provider (Resend for email, Web Push VAPID keys we generate) | "Your turn" notifications | 0.26.0 | free tier |
| 14 | Portal or store SDK accounts (itch.io, Poki, CrazyGames), domain name | Launch | 1.0.0 | varies |
| 15 | Decisions: hex grid (planned from 0.3.0), clan names and art direction sign-off | Design gates | 0.3.0, 0.20.0, 0.24.0 | none |

## Agent tools we build ourselves (in the repo)

| Tool | Version | Purpose |
| --- | --- | --- |
| `tools/wiki.ts` | 0.2.0 | Generates `docs/wiki/` from the core catalog and `RULES`; a test fails if it drifts |
| `tools/new-fix.sh`, `tools/new-harness.sh` | harness 1.0.0 | Start a game fix patch with a stated intent; start a harness change |
| `tools/assets/procedural.ts` | 0.3.0 | Seeded placeholder art in the final palette |
| `tools/assets/lint.ts`, `manifest.ts` | 0.24.0 | Naming, provenance, atlas manifest |
| `tools/assets/generate.ts` | 0.24.0 | AI image generation with provenance rows (needs item 6) |
| `tools/bots/*.ts` | 0.27.0 | Strategy bots reused by balance sweeps and empty-queue opponents |
