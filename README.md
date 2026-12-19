# Tacto

[![Live demo](https://img.shields.io/badge/live_demo-3ccf8a)](https://bali-six-ebon.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Node 24+](https://img.shields.io/badge/node-%3E%3D24-brightgreen)](package.json)

Open-source interactive React blocks and a unified spring motion system, built for developers and AI coding agents.

**Live demo: [bali-six-ebon.vercel.app](https://bali-six-ebon.vercel.app)** — 111 live blocks, interactive workbench, docs, and MCP server.

![Tacto — Living UI blocks for coding agents](public/og.png)

- **111 MIT React blocks** with unified light/dark theming, ready to copy or install via shadcn CLI (third-party MIT copyright notices are preserved in `public/licenses.txt`).
- **Unified spring motion system** with three presets (Calm, Elastic, Snappy) and live stiffness, damping, and mass tuning—plus `prefers-reduced-motion` support across the motion system and animated blocks.
- **Optional Web Audio feedback utility** (`src/lib/sound.ts`), muted by default and synthesized without external audio files.
- **Light & dark themes** powered by CSS variables, View Transitions theme switching, and editorial Bricolage Grotesque + Geist typography.
- **Built for coding agents**: installable Agent Skill (`skills/tacto/SKILL.md` / `/skill.md`), `/llms.txt`, `/llms-full.txt`, structured `/r/catalog.json`, shadcn-compatible `/r/*.json` bundles, zero-dependency CLI (`bin/tacto.mjs`) with discovery, layout recipes, install, tokens, skill install, static audit and opt-in visual audit, one-click **Copy for agent**, and [`AGENTS.md`](AGENTS.md).
- **Tacto Connect (MCP)**: read-only Model Context Protocol server with 9 tools, 9 resources (+ 2 templates), and 3 prompts over stdio (`npx -y github:sfaaf131/bali mcp`) and Streamable HTTP (`/api/mcp`), plus `/.well-known/mcp/server-card.json`. `export_design_context` accepts explicit slugs, a recipe ID, or both.
- **Tacto DNA & Vision**: W3C DTCG 2025.10 tokens (`/r/dna.json`), deterministic Chromium auditor (`npx -y github:sfaaf131/bali vision --url <url>`; install `playwright` + `@axe-core/playwright` + Chromium in your project, and pass `--allow-origin <origin>` for remote URLs other than localhost or the public Tacto host; in this repo `npm run vision -- --url <url>`), and static CSS/TSX auditor (`npm run upgrade-audit -- --dir <folder>`).
- **Optional Tacto Cloud**: feature-flagged Supabase-backed accounts, private saved specs, portable spec export (generated files, install command and `AGENTS.md` brief), credit-ledger foundations, and read-only billing status through the same-origin `/api/cloud` boundary. Stripe and managed generation remain inactive.
- **Privacy & security first**: the public catalog has 0 cookies, 0 telemetry, and 0 third-party browser network calls; strict CSP, `sha384` SRI, static registry security scanner, and MIT license. Optional Tacto Cloud uses first-party HttpOnly auth cookies only when explicitly enabled and authenticating.

## Quick start

> **Distribution**: Tacto is distributed directly from GitHub (`npx -y github:sfaaf131/bali …`) and through its public shadcn-compatible registry; there is no npm registry package yet. Node 24+ is required for the CLI, MCP server, and local builds.

Install any block as editable source code in your React project. Prerequisite: the target project must be a shadcn-initialized React + TypeScript app — run `npx shadcn@latest init` once if it is not (this creates `components.json` and the `@/` import alias). React and React DOM remain peer-provided by your application; only additional runtime packages are installed by the registry.

```bash
npx shadcn@latest add https://bali-six-ebon.vercel.app/r/prompt-box.json
```

Own blocks share a core installed under `components/tacto/` (`lib/feel.tsx`, `lib/sound.ts`, `lib/roving.ts`, `blocks.css`). Wrap your app once and import the styles:

```tsx
import { FeelProvider } from '@/components/tacto/lib/feel'
import '@/components/tacto/blocks.css'

<FeelProvider>
  <App />
</FeelProvider>
```

Self-contained blocks under `components/tacto/<block>/` ship with their own stylesheet and `components/tacto/LICENSES.txt`, and work standalone without `FeelProvider`.

### With coding agents

- **Install the Agent Skill**: `npx skills add sfaaf131/bali` (or fetch `/skill.md`).
- **Claude Code (MCP HTTP)**: `claude mcp add --transport http tacto https://bali-six-ebon.vercel.app/api/mcp`.
- **Cursor / Windsurf / Codex / Devin (MCP HTTP)**: `{ "mcpServers": { "tacto": { "url": "https://bali-six-ebon.vercel.app/api/mcp" } } }`.
- **Local stdio MCP via `npx`**: `{ "mcpServers": { "tacto": { "command": "npx", "args": ["-y", "github:sfaaf131/bali", "mcp"] } } }`.
- **CLI**: `npx -y github:sfaaf131/bali search "prompt"`, `info prompt-box`, `add prompt-box`, `recipes`, `recipe agent-console`, `add --recipe agent-console`, `dna tacto --format css`, `skill --target agents`, `audit`, `vision --url <url>`.
- **Static indexes**: `/llms.txt`, `/llms-full.txt`, `/r/catalog.json`, `/.well-known/mcp/server-card.json`, and [`AGENTS.md`](AGENTS.md).

## Development

Requires Node 24+ (`npm test` executes TypeScript files directly). Browser checks need Playwright Chromium: run `npx playwright install chromium` once after `npm ci` (add `--with-deps` on Linux).

```bash
npm ci
npx playwright install chromium # once: browsers for test:vision, test:cloud-ui and the audits
npm run dev                  # http://localhost:5173
npm run registry             # regenerates public/r, llms*.txt, robots.txt, sitemap.xml, and runtimes
npm run icons                # regenerates public/favicon.ico, icon-*.png, and apple-touch-icon.png
npm test                     # registry, security scanner, unit, MCP, and cloud-boundary tests
npm run test:vision          # Tacto Vision SSRF & Chromium verification
npm run test:cloud-ui        # Chromium cloud-route interaction & axe verification (requires npm run build first)
npm run test:sql             # PostgreSQL migration probes (needs TACTO_TEST_PG_URL; skips when unset)
npm run typecheck            # strict TypeScript check (tsc -b)
npm run lint                 # oxlint --deny-warnings (0 warnings)
npm run build                # strict TypeScript + Vite build + prerendered route HTML shells and 404.html
npm run audit:blocks         # 111 block pages at 1440 and 320 px; axe sample: 9 routes per theme (3 block pages, plus /cloud), light and dark
npm run audit:browser        # multi-viewport route & axe screenshot audit
npm run benchmark:consistency # controlled 3-condition Chromium visual consistency benchmark
npm run check:registry       # verifies generated registry files are in sync
npm run check:html           # verifies emitted prerendered route HTML and 404.html (after build)
npm run verify               # lint + registry sync + tests + vision + build + built HTML check + cloud UI + SQL probes (skips without TACTO_TEST_PG_URL)
npm run mcp                  # read-only stdio MCP server
```

`TACTO_URL` sets the public origin when regenerating indexes outside Vercel. Optional environment variables are documented in [`.env.example`](.env.example).

## Repository layout

- `src/blocks/`: Tacto React blocks (`tb-` CSS prefix in `blocks.css`), standalone MIT blocks, design tokens (`tacto-tokens.css`), and typed catalog data.
- `src/vendor/`: third-party MIT blocks preserved unmodified alongside their license notice.
- `src/lib/`: `feel.tsx`, `sound.ts`, `canvas.ts`, `dna.ts`, `highlight.ts`, and `site.ts`.
- `src/pages/`, `src/ui/`: site routes and UI components.
- `api/`: hardened serverless endpoints (`/api/mcp`, `/api/engine`, `/api/cloud`) with shared transport guards (`api/_guard.mjs`).
- `public/r/`: generated shadcn-compatible registry (`npm run registry`).
- `scripts/`: registry generator, MCP server, Tacto Vision, Tacto Upgrade, OG/icon generators, and test suites.

## Third-party notices & licenses

- Tacto itself is published under the [MIT License](LICENSE).
- Tacto ships **54 original React blocks** built by Tacto alongside **57 community MIT-licensed blocks** whose copyright notices and upstream sources are preserved in [`public/licenses.txt`](public/licenses.txt): 43 Bencho blocks live under `src/vendor/bencho/` (with `src/vendor/bencho/LICENSE`), and 14 adapted SmoothUI / Motion Primitives / Magic UI blocks live under `src/blocks/curated/`. Demo photography (CC0 1.0 / Unsplash) and self-hosted variable fonts (SIL OFL) are attributed there and in `public/licenses/`. Tacto is an independent project and is not affiliated with or endorsed by any upstream author or project.

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md) · [`ROADMAP.md`](ROADMAP.md) · [`AGENTS.md`](AGENTS.md) · [`RELEASE_READINESS.md`](RELEASE_READINESS.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/CLOUD.md`](docs/CLOUD.md) · [`LICENSE`](LICENSE) · [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)
