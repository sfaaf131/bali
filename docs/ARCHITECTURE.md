# Tacto Architecture, Security & Strategy

This document separates verified production components from planned optional capabilities.

## 1. Verified and running today

| Component | Description | Location | Verification |
| --- | --- | --- | --- |
| Catalog | 111 MIT React blocks with complete third-party notices in `/licenses.txt` | `src/blocks/`, `src/vendor/` | `npm run audit:blocks` checks all 111 pages at 1440/320 px with axe on a 9-route sample per theme; live CSP/HSTS headers are smoke-checked on the Vercel deployment |
| Registry | shadcn-compatible bundles (`/r/*.json`) and structured manifest (`/r/catalog.json`) | `public/r/`, `scripts/build-registry.mjs` | `npm run registry`, static security scan in `npm test`, real shadcn CLI E2E |
| Tacto DNA | Portable W3C DTCG 2025.10 tokens, layout recipes, WCAG contrast & spring physics validator | `src/lib/dna.ts`, `public/r/dna.json`, `public/r/recipes.json` | `npm test` |
| Tacto Connect | Read-only MCP server (9 tools, 9 resources + 2 templates) over stdio and Streamable HTTP (`/api/mcp`) | `scripts/mcp-core.mjs`, `scripts/mcp-server.mjs`, `api/mcp.mjs` | `scripts/mcp.test.mjs` |
| Tacto Vision | Deterministic Chromium visual/a11y/CWV/DNA auditor, usable in-repo and via `tacto vision` with lazy optional Playwright/Axe dependencies | `scripts/tacto-vision.mjs` | `npm run test:vision` |
| Design compiler | Deterministic intent → `TactoSpec v1` → five portable files at $0 cost | `src/platform/compiler.ts` | `scripts/unit.test.mjs` |
| Tacto Upgrade | Read-only static CSS & TSX auditor | `src/platform/upgrade.ts`, `scripts/tacto-upgrade.mjs` | `npm run upgrade-audit -- --dir <folder>`, `scripts/unit.test.mjs` |
| Engine API | Deterministic compilation and cost estimation; `generate` returns 503 without key | `api/engine.mjs` | `scripts/mcp.test.mjs` |
| Optional Tacto Cloud | Feature-flagged Supabase Auth/Postgres layer for accounts, private specs, credits, and billing foundations; off by default | `api/cloud.mjs`, `api/_cloud.mjs`, `supabase/migrations/` | `scripts/cloud.test.mjs` plus `npm run test:sql` PostgreSQL probes (`scripts/cloud-migration.test.mjs`) |
| Agent indexes | Rules and machine-readable catalog for coding agents | `AGENTS.md`, `/llms.txt`, `/llms-full.txt` | `scripts/registry.test.mjs` |

## 2. Security & privacy architecture

- **Isolated browser contexts**: Tacto Vision opens each URL in a fresh stateless browser context.
- **SSRF protection**: Tacto Vision only allows `http`/`https`, defaults strictly to loopback and the production host (plus exact `VERCEL_URL`), blocks private ranges, link-local/cloud metadata, IPv4-mapped IPv6 (`::ffff:`), and unspecified IPv6 (`[::]`) both pre-launch and per subresource request.
- **Hardened MCP, Engine & Cloud APIs**: exact `Origin` validation without wildcard preview subdomains, `application/json` CSRF enforcement, 32 KB body cap, iterative prototype-pollution and nesting/node-flood guards, bounded in-memory per-IP rate limiting (60 req/min per warm instance; add platform-level limits for production), and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` on JSON responses. MCP remains read-only; Engine generation is disabled without a provider adapter; Cloud is feature-flagged.
- **Zero tracking in the public product**: the catalog, registry, MCP and local tooling have no accounts, no cookies, no analytics, no application-level request logs, and zero third-party browser network requests. Optional Tacto Cloud is disabled by default; when explicitly enabled, it uses first-party HttpOnly auth cookies only during authentication and keeps all Supabase traffic server-side, so the browser CSP remains `connect-src 'self'`.
- **Cloud authorization boundary**: the browser never receives Supabase keys or tokens. `/api/cloud` validates user JWTs server-side, uses the user JWT for row-level-security-enforced spec CRUD, uses the secret key only for bootstrap/ledger/admin operations, stores tokens exclusively in HttpOnly SameSite=Strict cookies, and hard-deletes cloud data on self-service account deletion. See `docs/CLOUD.md`.
- **Code quality**: TypeScript `strict: true` across all configs, `oxlint --deny-warnings` (0 warnings), and automated static security scanning of every registry JSON bundle.
