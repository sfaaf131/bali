# AGENTS.md

Guide for coding agents consuming or contributing to Tacto 2.1: 111 open-source React blocks (MIT).

## Discovery

- `/skill.md` and `skills/tacto/SKILL.md`: installable Agent Skill (`npx skills add sfaaf131/bali`).
- `/r/catalog.json`: structured manifest of all 111 blocks (category, license, dependencies, controls, and usage constraints).
- `/r/registry.json`: shadcn-compatible registry index.
- `/r/<slug>.json`: self-contained block bundle with files and exact npm dependencies.
- `/llms.txt`: concise agent index. `/llms-full.txt`: complete block reference with full source code.
- `/r/dna.json` (W3C DTCG 2025.10), `/r/dna-presets.json`, and `/r/recipes.json`: portable design tokens and layout recipes.
- `/.well-known/mcp/server-card.json`: MCP Server Card discovery manifest.
- Zero-dependency CLI: `npx -y github:sfaaf131/bali <mcp|list|search|info|add|recipes|recipe|dna|skill|audit|vision>`. Install a recipe with `add --recipe <id>`; `recipe <id>` prints its block set, rules, and exact install command.
- Read-only MCP server: `npx -y github:sfaaf131/bali mcp` (stdio) or `POST /api/mcp` (Streamable HTTP). Nine tools (`search_components`, `get_component`, `get_design_system`, `get_layout_recipe`, `inspect_design_consistency`, `export_design_context`, `compile_design_spec`, `validate_design_spec`, `audit_existing_css`), 9 resources (+ `tacto://block/{slug}` and `tacto://dna/{skin}` templates), and 3 prompts (`pick-block`, `build-page`, `audit-ui`). `get_layout_recipe` returns an install command and `export_design_context` works with `slugs`, `recipeId`, or both.
- Tacto Vision: `npx -y github:sfaaf131/bali vision --url <url>` (or `npm run vision -- --url <url>` in this repo). Localhost and the public Tacto host are allowed by default; pass `--allow-origin <origin>` for your own deployment or remote URL. Browser dependencies are optional: install `playwright` and `@axe-core/playwright` in the target project plus `npx playwright install chromium`.

## Installation

```bash
npx shadcn@latest add <origin>/r/<slug>.json
# or a whole layout recipe (resolves its recommended blocks first):
npx -y github:sfaaf131/bali add --recipe <recipe-id>
```

- Prerequisite: a shadcn-initialized React + TypeScript project (`npx shadcn@latest init` creates `components.json` and the `@/` alias). Registry bundles declare their own npm dependencies.
- Tacto own blocks share a core installed under `components/tacto/`. Wrap your app once in `<FeelProvider>` (`components/tacto/lib/feel.tsx`) and import `components/tacto/blocks.css`.
- Self-contained blocks under `components/tacto/<block>/` (MIT) include their own CSS. Keep `components/tacto/LICENSES.txt` alongside the code.

## Motion, sound, and styling rules

- Read the active spring from `useFeel().spring`. Do not hardcode incompatible custom springs.
- `play(name)` is optional and muted by default; trigger it only in direct response to a user gesture, never on mount or in loops.
- Respect `prefers-reduced-motion` everywhere (opacity-only transitions).
- Use CSS custom properties (`--bg`, `--surface`, `--panel`, `--ink`, `--muted`, `--line`, `--accent`, `--ok`, `--bad`) so blocks adapt automatically to light and dark mode.
- Keep the `tb-` class prefix on own blocks.
- Read "When to use" and "When not to use" before picking a block.

## Verification commands

```bash
npm run registry       # regenerates public/r, llms*.txt, robots.txt, sitemap.xml, and runtimes
npm test
npm run test:vision
npm run test:cloud-ui  # Chromium /cloud flow + axe (requires npm run build first; included in npm run verify)
npm run test:sql       # PostgreSQL migration probes (needs TACTO_TEST_PG_URL; skips when unset)
npm run lint           # oxlint --deny-warnings
npm run build          # strict TypeScript + Vite + prerendered route HTML
npm run check:html     # verifies emitted route HTML metadata and 404.html
npm run audit:blocks   # 111 block pages at 1440 and 320 px; axe sample: 9 routes per theme (3 block pages, plus /cloud), light and dark
```

Browser-based checks need Playwright Chromium: run `npx playwright install chromium` once (`--with-deps` on Linux).

After changing blocks, core files, or catalog metadata, run `npm run registry` and confirm generated files are in sync. Do not modify `src/vendor/bencho/` except for documented bug or accessibility fixes.
