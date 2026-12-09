# Tacto Architecture, Security & Strategy

This document separates verified production components from planned optional capabilities.

## 1. Verified and running today

| Component | Description | Location | Verification |
| --- | --- | --- | --- |
| Catalog | 114 MIT React blocks (54 own, 43 Bencho, 17 curated) with full attributions in `/licencias.txt` | `src/blocks/`, `src/vendor/bencho/` | `npm run audit:blocks` checks all 114 pages under strict CSP |
| Registry | shadcn-compatible bundles (`/r/*.json`) and structured manifest (`/r/catalog.json`) | `public/r/`, `scripts/build-registry.mjs` | `npm run registry`, static security scan in `npm test`, real shadcn CLI E2E |
| Tacto DNA | Portable W3C DTCG 2025.10 tokens, layout recipes, WCAG contrast & spring physics validator | `src/lib/dna.ts`, `public/r/dna.json`, `public/r/recipes.json` | `npm test` |
| Tacto Connect | Read-only MCP server (9 tools, 8 resources) over stdio and Streamable HTTP (`/api/mcp`) | `scripts/mcp-core.mjs`, `scripts/mcp-server.mjs`, `api/mcp.mjs` | `scripts/mcp.test.mjs` |
| Tacto Vision | Deterministic Chromium visual/a11y/CWV/DNA auditor | `scripts/tacto-vision.mjs` | `npm run test:vision` |
| Design compiler | Deterministic intent → `TactoSpec v1` → five portable files at $0 cost | `src/platform/compiler.ts` | `scripts/unit.test.mjs` |
| Tacto Upgrade | Read-only static CSS & TSX auditor | `src/platform/upgrade.ts`, `scripts/tacto-upgrade.mjs` | `npm run upgrade-audit`, `scripts/unit.test.mjs` |
| Engine API | Deterministic compilation and cost estimation; `generate` returns 503 without key | `api/engine.mjs` | `scripts/mcp.test.mjs` |
| Agent indexes | Rules and machine-readable catalog for coding agents | `AGENTS.md`, `/llms.txt`, `/llms-full.txt` | `scripts/registry.test.mjs` |

## 2. Security & privacy architecture

- **Isolated browser contexts**: Tacto Vision opens each URL in a fresh stateless browser context.
- **SSRF protection**: Tacto Vision only allows `http`/`https`, defaults strictly to loopback and the production host (plus exact `VERCEL_URL`), blocks private ranges, link-local/cloud metadata, IPv4-mapped IPv6 (`::ffff:`), and unspecified IPv6 (`[::]`) both pre-launch and per subresource request.
- **Hardened MCP & Engine APIs**: read-only, exact `Origin` validation without wildcard preview subdomains, `application/json` CSRF enforcement, 32 KB body cap, iterative prototype-pollution and nesting/node-flood guards on both HTTP and stdio, bounded per-IP rate limiting (60 req/min), and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` on JSON responses.
- **Zero tracking**: no accounts, no cookies, no analytics, no server request logs, and zero third-party network requests.
- **Code quality**: TypeScript `strict: true` across all configs, `oxlint --deny-warnings` (0 warnings), and automated static security scanning of every registry JSON bundle.
