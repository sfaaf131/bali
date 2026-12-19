# Roadmap

This roadmap separates what ships and is verified today from work in progress or future ideas.

## Available today (MIT, open source)

- 111 polished MIT React blocks with a shadcn-compatible registry (`/r/*.json`) and 1-click CLI copy.
- Unified spring motion system (`FeelProvider`, `useFeel()`, Calm/Elastic/Snappy presets) with `prefers-reduced-motion`.
- Tacto Connect: read-only MCP server with 9 tools, 9 resources (+ templates), 3 prompts, and `/.well-known/mcp/server-card.json` over stdio (`npx -y github:sfaaf131/bali mcp`) and HTTP (`/api/mcp`).
- Installable Agent Skill (`skills/tacto/SKILL.md` / `/skill.md`, `npx skills add sfaaf131/bali`) and zero-dependency CLI (`bin/tacto.mjs`).
- Tacto DNA (`/r/dna.json`), deterministic design compiler (`src/platform/compiler.ts`), Tacto Vision (`npm run vision`), and Tacto Upgrade (`npm run upgrade-audit`).
- `AGENTS.md`, `/llms.txt`, `/llms-full.txt`, and `/r/catalog.json` for coding agents.
- Optional Tacto Cloud foundation, feature-flagged off by default: Supabase Auth, private saved specs, account deletion, idempotent credit ledger, and read-only billing status. Stripe and managed generation remain inactive.

## In progress

- Tailwind v4 integration: the exported `@theme` aliases the live runtime tokens so consumer utilities (`bg-surface`, `text-ink`) track theme flips and overrides. Full utility rewrites of the blocks themselves are deliberately rejected: semantic CSS composes better with the vendored upstream sync, and converting 342 descendant selectors across 111 blocks would double the maintenance surface for no consumer benefit — blocks already work unchanged inside Tailwind projects.
- Optional server-side LLM provider adapter for `/api/engine` (`generate` currently returns `503 unconfigured` without `TACTO_AI_API_KEY`).

## Principles

- The public catalog and everything installable under "Available today" stays MIT-licensed and works with zero accounts, zero cookies, and zero telemetry. Tacto Cloud remains optional and never gates the open-source surface.
- Local tooling and the read-only MCP server never depend on paid services.
