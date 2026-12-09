# Tacto `v2.0.0`: Launch Readiness Report

Production URL: https://bali-six-ebon.vercel.app/ (verified locally and live on December 9, 2026).

## Verified Quality Gates

| Area | Result |
| --- | --- |
| Catalog | 114 polished MIT React blocks (54 own, 43 Bencho, 17 curated; `npm run registry`: `registry: 114 blocks + core`) |
| Layout | Ordered, flush CSS Grid: 38 × 3 desktop, 57 × 2 tablet, 11 × 3 Home showcase (0 orphan cards) |
| Language | 100% English across site chrome, all 114 live demos, docs, `llms.txt`, `catalog.json`, MCP, API, and `og.png` |
| Tests | `npm test` 71/71 (including static security scan of all 115 registry bundles), `npm run test:vision` 2/2 |
| Lint | `oxlint --deny-warnings`: 0 errors, 0 warnings |
| Types | TypeScript `strict: true` across both configs: 0 errors |
| Build | 0 errors, 0 `data:font/` in CSS; automatic `<link rel="preload" as="font">` for Bricolage Grotesque & Geist |
| Dependencies | `npm audit`: 0 vulnerabilities; `npm ci --dry-run`: clean |
| Browser QA | `npm run audit:blocks` under exact `vercel.json` CSP: 114/114 block pages, search/palette/storage scenarios, axe WCAG 2.2 AA light & dark, 0 failures, 0 CSP errors |
| Real CLI E2E | `npx --yes shadcn@4.24.1 add` on `huddle`, `animated-beam`, and `prompt-box`: exit 0 under `components/tacto/...` |

## Security & Privacy

- Strict CSP (`script-src 'self'`, no `unsafe-inline` for scripts), HSTS preload, COOP, CORP, `Referrer-Policy: no-referrer`, `Origin-Agent-Cluster`, 18-directive `Permissions-Policy`, and `sha384` SRI on `/theme-init.js`. Static JSON-LD causes 0 CSP violations.
- `/.well-known/security.txt` (RFC 9116) pointing to `/docs#privacy` and GitHub private security advisories.
- Read-only MCP server (9 tools, 8 resources) over `/api/mcp` and stdio: 32 KB message cap, prototype-pollution and JSON nesting/node-flood guards, exact origin validation without wildcard preview subdomains, 60 req/min per-IP rate limiting, and API `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- Tacto Vision SSRF protection blocks private networks, cloud metadata, IPv4-mapped IPv6 (`::ffff:`), and unspecified IPv6 (`[::]`).
- **0 cookies**, **0 third-party requests**, **0 server logs**, and only 3 `localStorage` keys (`tacto-theme`, `tacto-feel`, `tacto-muted`) with one-click **Clear local data** in `/docs#privacy`.
