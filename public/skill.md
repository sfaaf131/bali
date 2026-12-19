---
name: tacto
description: Discover, select, install, and style Tacto's 111 MIT-licensed interactive React blocks, unified spring motion system (FeelProvider), and W3C DTCG design tokens via CLI or MCP. Use when building React interfaces, AI agent UIs, dashboards, interactive controls, or auditing CSS/TSX design consistency.
---

# Tacto

Use this skill when building or refining React UI with [Tacto](https://bali-six-ebon.vercel.app) — 111 open-source (MIT) interactive React blocks and a unified spring motion system (`FeelProvider`).

## 1. Discovery (pick before installing)

Prefer the Tacto MCP server when connected; otherwise use the CLI or public JSON manifests.

- **MCP HTTP (recommended, zero install)**: `https://bali-six-ebon.vercel.app/api/mcp`
- **MCP stdio**: `npx -y github:sfaaf131/bali mcp`
- **CLI search**: `npx -y github:sfaaf131/bali search "<query>"`
- **CLI inspect**: `npx -y github:sfaaf131/bali info <slug>`
- **CLI recipes**: `npx -y github:sfaaf131/bali recipes` and `recipe <id>`
- **Static indexes**:
  - `https://bali-six-ebon.vercel.app/llms.txt` (concise catalog)
  - `https://bali-six-ebon.vercel.app/r/catalog.json` (structured metadata, `use`, `avoid`, `motion`, `a11y`, dependencies)
  - `https://bali-six-ebon.vercel.app/r/recipes.json` (5 curated layout recipes)
  - `https://bali-six-ebon.vercel.app/r/dna.json` (W3C DTCG 2025.10 tokens)

Always check each block's `use` and `avoid` guidance before installing.

## 2. Installation

Install any block as editable source code via the shadcn CLI (or Tacto CLI wrapper). The target project must be a shadcn-initialized React + TypeScript app (`npx shadcn@latest init` creates `components.json` and the `@/` alias):

```bash
npx shadcn@latest add https://bali-six-ebon.vercel.app/r/<slug>.json
```

Or with the Tacto CLI (validates slugs against the catalog first):

```bash
npx -y github:sfaaf131/bali add <slug> [more-slugs...]
npx -y github:sfaaf131/bali add --recipe <recipe-id>
```

### Setup by block type

- **Tacto own blocks** (`components/tacto/<Block>.tsx`):
  1. Import `@/components/tacto/blocks.css` once in your app entry.
  2. Wrap your app root once in `<FeelProvider>` from `@/components/tacto/lib/feel`.
- **Self-contained blocks** (`components/tacto/<slug>/`):
  - Ship with their own CSS and `components/tacto/LICENSES.txt`.
  - Work standalone without `<FeelProvider>`, and honor `.dark` or `data-theme="dark"`.

## 3. Non-negotiable conventions

1. **Unified spring**: read motion from `useFeel().spring` (`calm`, `elastic`, `snappy`, or custom). Never hardcode conflicting spring physics.
2. **Reduced motion**: respect `prefers-reduced-motion` everywhere (collapse transforms/scales to opacity-only transitions).
3. **Optional sound**: `play(name)` from `lib/sound.ts` is muted by default; trigger only on direct user gestures, never on mount or in loops.
4. **Theme tokens**: use CSS custom properties (`--bg`, `--surface`, `--panel`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-text`, `--ok`, `--bad`) instead of hardcoded hex colors.
5. **Class prefix & licenses**: keep `tb-` class names on own blocks and retain `components/tacto/LICENSES.txt` when shipping third-party MIT blocks.
6. **Privacy & security**: installable blocks have zero third-party network calls, zero `dangerouslySetInnerHTML`, and zero cookies/telemetry.

## 4. MCP tool workflow

When Tacto MCP is connected, follow this sequence:

1. `search_components` — find candidate blocks by query, category (`Agents`, `Inputs`, `Feedback`, `Navigation`, `Data`, `Text`, `Backgrounds`, `Effects`, `Sections`), or `flagshipOnly`.
2. `get_component` — read `use`, `avoid`, `motion`, `a11y`, dependencies, and install command.
3. `get_layout_recipe` / `compile_design_spec` — plan multi-section pages with verified blocks. `get_layout_recipe` includes the exact install command, and `export_design_context` accepts `recipeId` alone to brief all recommended blocks (or pass explicit `slugs`).
4. `get_design_system` (`dtcg` | `css` | `tailwind` | `summary`) — export theme tokens for one of the 5 skins (`tacto`, `cobalto`, `bosque`, `chicle`, `lima`). The Tailwind v4 output aliases the live runtime tokens (`--color-surface: var(--surface, #fallback)`), so consumer utilities like `bg-surface` or `text-ink` follow theme flips and token overrides; never flatten it to raw hex when the project installs the core tokens.
5. `audit_existing_css` & `inspect_design_consistency` — check WCAG 2.2 AA contrast, hardcoded colors, radius drift, reduced-motion coverage, and spring stability before finishing.

## 5. Verification

After installing or customizing blocks in a consumer project:

- Run TypeScript check (`tsc --noEmit` or `npm run typecheck`) and build.
- Verify light and dark mode contrast and keyboard navigation (Tab, Enter/Space, Arrow keys, Escape).
- Verify `prefers-reduced-motion: reduce` disables displacement and scale animations.
- For deterministic visual, accessibility (axe), Core Web Vitals, overflow, and token-drift evidence, run `npx -y github:sfaaf131/bali vision --url <url>` after installing `playwright` + `@axe-core/playwright` (`npx playwright install chromium`) in the project. Localhost and the public Tacto host are allowed by default; pass `--allow-origin <origin>` for your own deployment or remote URL.
