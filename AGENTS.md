# AGENTS.md

Guide for coding agents consuming or contributing to Tacto 2.0: 114 open-source React blocks (MIT).

## Discovery

- `/r/catalog.json`: structured manifest of all 114 blocks (category, license, dependencies, controls, and usage constraints).
- `/r/registry.json`: shadcn-compatible registry index.
- `/r/<slug>.json`: self-contained block bundle with files and exact npm dependencies.
- `/llms.txt`: concise agent index. `/llms-full.txt`: complete block reference with full source code.
- `/r/dna.json` (W3C DTCG 2025.10), `/r/dna-presets.json`, and `/r/recipes.json`: portable design tokens and layout recipes.
- Read-only MCP server: `node scripts/mcp-server.mjs` (stdio) or `POST /api/mcp` (Streamable HTTP). Nine tools: `search_components`, `get_component`, `get_design_system`, `get_layout_recipe`, `inspect_design_consistency`, `export_design_context`, `compile_design_spec`, `validate_design_spec`, `audit_existing_css`.

## Installation

```bash
npx shadcn@latest add <origin>/r/<slug>.json
```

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
npm run lint           # oxlint --deny-warnings
npm run build          # strict TypeScript + Vite
npm run audit:blocks   # browser audit of all 114 blocks + axe WCAG 2.2 AA
```

After changing blocks, core files, or catalog metadata, run `npm run registry` and confirm generated files are in sync. Do not modify `src/vendor/bencho/` except for documented bug or accessibility fixes.
