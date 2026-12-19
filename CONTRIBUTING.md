# Contributing to Tacto

Thank you for helping improve Tacto. This guide summarizes how to work in the repository.

## Local setup

Requires Node 24+.

```bash
npm ci
npx playwright install chromium   # browser checks (add --with-deps on Linux)
npm run dev   # http://localhost:5173
```

## Adding or editing a block

- One file per own block: `src/blocks/<Name>.tsx` with a default export.
- Styles live in `src/blocks/blocks.css` using the `tb-` class prefix and CSS variables so both light and dark themes work automatically.
- Read spring physics from `useFeel().spring`; do not define incompatible custom springs.
- Sound feedback via `play(name)` is optional and muted by default; only trigger on direct user interaction.
- Respect `prefers-reduced-motion` (collapse translations/scales to opacity fades).
- Ensure full keyboard operability and WCAG 2.2 AA contrast in light and dark mode.
- Complete the catalog entry (`src/blocks/index.ts`, `more.ts`, or `more2.ts`): `use`, `avoid`, `motion`, `a11y`, `ai`, `controls`, and `sounds`.

Note that consumers install blocks into `components/tacto/` (`components/tacto/lib/feel.tsx`, `components/tacto/blocks.css`, `components/tacto/<block>/`), so docs and agent prompts must reference those installed paths.

After editing blocks, core files, or catalog metadata, run `npm run registry` to regenerate `public/r/`, `public/llms*.txt`, `public/skill.md`, `public/.well-known/mcp/server-card.json`, `public/robots.txt`, `public/sitemap.xml`, and the `scripts/*-runtime.mjs` mirrors (CI verifies they are in sync). If you update `public/icon.svg`, run `npm run icons` to regenerate the PNG and ICO icons.

## Third-party notices

`src/vendor/bencho/` preserves third-party MIT blocks with the documented accessibility modifications inventoried in `src/vendor/bencho/UPSTREAM.md`. Keep `src/vendor/bencho/LICENSE` and `public/licenses.txt` intact, avoid modifying vendored files except for documented bug or accessibility fixes, and record any new divergence in that inventory.

## Before opening a pull request

```bash
npm run registry      # regenerates public/r, llms*.txt, and the runtime mirrors
npm test              # registry, unit, MCP, block-props, and cloud-boundary tests
npm run typecheck     # strict TypeScript
npm run lint          # oxlint --deny-warnings
npm run build         # typecheck + production bundle
npm run test:cloud-ui # Chromium /cloud flow + axe (requires npm run build first)
npm run test:sql      # PostgreSQL migration probes (needs TACTO_TEST_PG_URL; skips when unset)
npm run test:vision   # Tacto Vision self-tests (no server needed)
npm run build && npm run preview   # serve the production build first…
npm run audit:blocks  # …then audit all 111 blocks + axe (defaults to http://127.0.0.1:4173; override with TACTO_BASE_URL)
```

`npm run verify` chains lint, registry sync, tests, vision, build, built HTML checks, cloud UI, and SQL probes (skips cleanly without `TACTO_TEST_PG_URL`) in one command. The full browser sweep (`npm run audit:blocks`) needs a running preview (`npm run build && npm run preview`) and runs in CI's browser-qa job.

`audit:blocks` and `audit:browser` drive the production build through Playwright, so they need a running server; both fail fast with instructions when nothing answers at the target URL. Iterating on one block? Pass slugs to narrow the sweep while still running every interaction scenario: `npm run audit:blocks -- prompt-box combobox`. Focused test files work the same way: `node --test scripts/mcp.test.mjs` or `--test-name-pattern='search'`.

The repository compiles with TypeScript `strict: true` and lints with `oxlint --deny-warnings` (zero warnings policy). Describe what changed and why, attach screenshots for visual updates, and follow the [Code of Conduct](CODE_OF_CONDUCT.md).
