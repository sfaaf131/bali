# Tacto v2.1.0: Launch Readiness Report

Production URL: https://bali-six-ebon.vercel.app/ (verified live on December 19, 2026).

## Verified Quality Gates

| Area | Result |
| --- | --- |
| Catalog | 111 polished MIT React blocks (`npm run registry`: `registry: 111 blocks + core`; third-party MIT notices in `/licenses.txt`) |
| Layout | Ordered, flush CSS Grid: 37 × 3 desktop, 11 × 3 Home showcase (0 orphan cards) |
| Language | 100% English across site chrome, all 111 live demos, docs, `llms.txt`, `catalog.json`, MCP, API, and `og.png` |
| Tests | `npm test` 167/167 (registry, security scanner, unit, MCP, block props, and cloud-boundary tests), `npm run test:vision` 13/13, `npm run test:sql` 2/2 against PostgreSQL 16 (or 15 locally) |
| Packaging | Zero runtime dependencies (`dependencies: {}`): `npm pack` ships 138 files (CLI, MCP, Tacto Vision, registry, skills, licenses) without site-only dev dependencies; optional `playwright` + `@axe-core/playwright` peers load lazily for `tacto vision` |
| Lint | `oxlint --deny-warnings`: 0 errors, 0 warnings |
| Types | TypeScript `strict: true` across both configs: 0 errors |
| Build | 0 errors, 0 `data:font/` in CSS; automatic `<link rel="preload" as="font">` for Bricolage Grotesque & Geist; `scripts/build-route-html.mjs` emits 122 prerendered route pages with per-route title/description/canonical/og:url (home counts templated from the catalog) plus `404.html` (noindex, no canonical), and `npm run check:html` verifies the emitted HTML so Vercel serves route-specific raw metadata and real 404 status via `cleanUrls` |
| Dependencies | `npm audit`: 0 vulnerabilities; `npm ci --dry-run`: clean |
| Browser QA | `npm run audit:blocks` covers 111 block pages at 1440 and 320 px; axe sample: 9 routes per theme (3 block pages, plus `/cloud`), light and dark. Catalog preview cards are inert with a pointer overlay that opens the block page. Verified under the production CSP: keyboard/focus-trap, SPA-heading focus, menu/listbox/bottom-sheet and vendored composite-control keyboard interaction, mobile-navigation containment, reduced-motion, legacy-theme, and corrupted-storage scenarios, axe WCAG 2.2 AA light & dark, 0 failures, 0 CSP errors |
| Cloud | `npm run test:cloud-ui` drives `/cloud` in Chromium with same-origin API mocks (disabled state with self-host guide link, sign-up notice, PKCE code exchange, sign-in, compile, save, load, revision update, portable export with copy/download, delete, mobile layout, account deletion, axe, console errors, third-party requests, token-like storage keys). `npm run test:sql` applies the migration to PostgreSQL with Supabase-compatible auth stubs and asserts ledger idempotency/concurrency, caps, refunds, RLS isolation, grants, quota trigger, and SECURITY DEFINER hardening |
| Real CLI E2E | `npx --yes shadcn@4.24.1 add` on `huddle`, `wallet-card`, and `prompt-box`: exit 0 under `components/tacto/...`; the exact final `prompt-box` package was also installed into a clean Vite consumer and passed `tsc -b && vite build` with the shared `lib/roving.ts` core |

## Security & Privacy

- Strict CSP (`script-src 'self'`, no `unsafe-inline` for scripts), HSTS preload, COOP, CORP, `Referrer-Policy: no-referrer`, `Origin-Agent-Cluster`, 18-directive `Permissions-Policy`, and `sha384` SRI on `/theme-init.js`. Static JSON-LD causes 0 CSP violations.
- `/.well-known/security.txt` (RFC 9116) pointing to `/docs#privacy` and GitHub private security advisories.
- Read-only MCP server (9 tools, 9 resources + 2 templates) over `/api/mcp` and stdio: both transports enforce the 32 KB message cap plus prototype-pollution and JSON nesting/node-flood guards; the HTTP transport additionally enforces exact origin validation without wildcard preview subdomains, CSRF `application/json` checks, and a best-effort 60 req/min per-instance rate limit, with API `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- Canonical public schema values are English (`light`/`dark`, `calm`/`elastic`/`snappy`/`custom`, `compact`/`balanced`/`spacious`) with backward-compatible acceptance of legacy Spanish aliases.
- Tacto Vision SSRF protection blocks private networks, cloud metadata, IPv4-mapped IPv6 (`::ffff:`), and unspecified IPv6 (`[::]`).
- Honest social-proof primitives: testimonial, statistics, and logo-band demos are explicitly labeled as samples/placeholders rather than invented traction or customer claims.
- **Public catalog: 0 cookies**, **0 third-party requests**, no application-level request logging of secrets or payloads, and only 3 persistent `localStorage` keys (`tacto-theme`, `tacto-feel`, `tacto-muted`) — the 3 keys stay identical when optional Tacto Cloud is enabled (cloud tokens are never written to browser storage). A transient `tacto-chunk-reload` session key may prevent reload loops after deployments; one-click **Clear local data** in `/docs#privacy` removes both local and session Tacto keys. Optional Tacto Cloud is feature-flagged off by default; when explicitly enabled it uses first-party `HttpOnly` `SameSite=Strict` cookies only during authentication and keeps every Supabase request server-side (see `docs/CLOUD.md`).
