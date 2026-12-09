# Tacto

Open-source interactive React blocks and a unified spring motion system, built for developers and AI coding agents.

- **111 MIT React blocks** (54 own, 43 vendored from Bencho, 14 adapted from SmoothUI, Motion Primitives, and Magic UI), with complete third-party attributions in `public/licencias.txt`.
- **Unified spring motion system** with three presets (Calm, Elastic, Snappy) and live stiffness, damping, and mass tuning—plus full `prefers-reduced-motion` support.
- **Optional Web Audio feedback utility** (`src/lib/sound.ts`), muted by default and synthesized without external audio files.
- **Light & dark themes** powered by CSS variables, View Transitions theme switching, and editorial Bricolage Grotesque + Geist typography.
- **Built for coding agents**: `/llms.txt`, `/llms-full.txt`, structured `/r/catalog.json`, shadcn-compatible `/r/*.json` bundles, one-click **Copy for agent**, and [`AGENTS.md`](AGENTS.md).
- **Tacto Connect (MCP)**: read-only Model Context Protocol server with 9 tools and 8 resources over stdio (`npm run mcp`) and Streamable HTTP (`/api/mcp`).
- **Tacto DNA & Vision**: W3C DTCG 2025.10 tokens (`/r/dna.json`), deterministic Chromium auditor (`npm run vision`), and static CSS/TSX auditor (`npm run upgrade-audit`).
- **Privacy & security first**: 0 cookies, 0 telemetry, 0 third-party network calls, strict CSP, `sha384` SRI, static registry security scanner, and MIT license.

## Quick start

Install any block as editable source code in your React project:

```bash
npx shadcn@latest add https://bali-six-ebon.vercel.app/r/huddle.json
```

Own blocks share a core installed under `components/tacto/` (`lib/feel.tsx`, `lib/sound.ts`, `blocks.css`). Wrap your app once and import the styles:

```tsx
import { FeelProvider } from '@/components/tacto/lib/feel'
import '@/components/tacto/blocks.css'

<FeelProvider>
  <App />
</FeelProvider>
```

Self-contained blocks under `components/tacto/<block>/` ship with their own stylesheet and `components/tacto/LICENSES.txt`, and work standalone without `FeelProvider`.

### With coding agents

- `/llms.txt` lists every block; `/llms-full.txt` includes full source code; `/r/catalog.json` provides structured metadata for all 111 blocks.
- Connect over MCP: `{ "mcpServers": { "tacto": { "url": "https://bali-six-ebon.vercel.app/api/mcp" } } }`.
- [`AGENTS.md`](AGENTS.md) summarizes conventions for agents consuming or contributing to Tacto.

## Development

Requires Node 24 (recommended) or 22.18+ (`npm test` executes TypeScript files directly).

```bash
npm ci
npm run dev                  # http://localhost:5173
npm run registry             # regenerates public/r, llms*.txt, robots.txt, sitemap.xml, and runtimes
npm run icons                # regenerates public/favicon.ico, icon-*.png, and apple-touch-icon.png
npm test                     # registry, security scanner, unit, and MCP tests
npm run test:vision          # Tacto Vision SSRF & Chromium verification
npm run typecheck            # strict TypeScript check (tsc -b)
npm run lint                 # oxlint --deny-warnings (0 warnings)
npm run build                # strict TypeScript + Vite production build
npm run audit:blocks         # real browser check of all 111 block pages + axe WCAG 2.2 AA
npm run audit:browser        # multi-viewport route & axe screenshot audit
npm run benchmark:consistency # controlled 3-condition Chromium visual consistency benchmark
npm run mcp                  # read-only stdio MCP server
```

`TACTO_URL` sets the public origin when regenerating indexes outside Vercel. Optional environment variables are documented in [`.env.example`](.env.example).

## Repository layout

- `src/blocks/`: own React blocks (`tb-` CSS prefix in `blocks.css`), `curated/` adapted MIT blocks, and catalog definitions (`index.ts`, `more.ts`, `more2.ts`, `curated.ts`, `bencho.ts`).
- `src/vendor/bencho/`: 43 vendored MIT blocks from [Bencho](https://bencho.dev) and their license.
- `src/lib/`: `feel.tsx`, `sound.ts`, `canvas.ts`, `dna.ts`, `highlight.ts`, and `site.ts`.
- `src/pages/`, `src/ui/`: site routes and UI components.
- `api/`: hardened serverless endpoints (`/api/mcp`, `/api/engine`) with shared transport guards (`api/_guard.mjs`).
- `public/r/`: generated shadcn-compatible registry (`npm run registry`).
- `scripts/`: registry generator, MCP server, Tacto Vision, Tacto Upgrade, OG generator, and test suites.

## Third-party code & licenses

- `src/vendor/bencho/` contains 43 free MIT blocks from [Bencho](https://bencho.dev) (© 2026 Lorenzo Cabra). Notice preserved in `src/vendor/bencho/LICENSE` and `public/licencias.txt`. Tacto is not affiliated with Bencho.
- `src/blocks/curated/` contains 14 MIT blocks adapted from SmoothUI, Motion Primitives, and Magic UI. Full copyright notices live in `public/licencias.txt`.
- Demo photography in `public/lab`, `public/crowd`, and `public/blocks` is self-hosted (CC0 1.0 Wikimedia Commons and Unsplash License; attributions in `public/licencias.txt`).
- Self-hosted variable fonts (Bricolage Grotesque, Geist, Geist Mono) ship under SIL Open Font License (`public/licenses/`).

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md) · [`ROADMAP.md`](ROADMAP.md) · [`AGENTS.md`](AGENTS.md) · [`RELEASE_READINESS.md`](RELEASE_READINESS.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`LICENSE`](LICENSE) · [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)
