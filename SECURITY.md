# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| `2.1.0` and `main` | Yes |
| Earlier releases | No |

## Reporting a vulnerability

Do not open a public issue. Use GitHub private security advisories:
<https://github.com/sfaaf131/bali/security/advisories/new>

Include a clear description, reproduction steps, affected route or block, and estimated impact. Contact details and policy are also published at `/.well-known/security.txt`.

## Security & privacy posture

- Tacto is a static React + Vite application plus a copy-and-own MIT component registry. The public catalog has no user accounts, no cookies, no analytics or telemetry, and makes zero third-party browser network requests (all fonts and demo photos are self-hosted). Optional Tacto Cloud is feature-flagged off by default; when enabled, accounts use first-party HttpOnly SameSite=Strict cookies during authentication and all Supabase traffic remains server-side. See `docs/CLOUD.md`.
- `vercel.json` enforces a strict CSP (`script-src 'self'`, no `unsafe-inline` for scripts), HSTS with `preload`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Origin-Agent-Cluster`, and an 18-directive `Permissions-Policy`. `/theme-init.js` is pinned with `sha384` Subresource Integrity verified in tests.
- API endpoints (`/api/mcp`, `/api/engine`, `/api/cloud`) add `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- Both HTTP and stdio MCP transports enforce a 32 KB message limit plus prototype-pollution (`__proto__`/`constructor`/`prototype`) and JSON nesting/node-flood guards. The HTTP transport additionally enforces exact origin validation (no wildcard preview subdomains), CSRF `application/json` checks, and a bounded in-memory per-IP rate limit (60 requests/minute per warm serverless instance). Rate-limit IP extraction trusts `x-vercel-forwarded-for` on Vercel and falls back to `x-real-ip`, `x-forwarded-for`, or the socket address, so self-hosted deployments should run behind a trusted reverse proxy that strips client-supplied forwarding headers.
- **Rate limiting scope**: the in-memory limiter in `api/_guard.mjs` is best-effort per serverless instance; cold starts and parallel instances do not share buckets. Production deployments should add platform-level rate limits (for example Vercel Firewall rules on `/api/mcp`, `/api/engine`, and especially `/api/cloud` auth actions) and rely on Supabase Auth's own throttling for credential endpoints. See `docs/CLOUD.md`.
- Automated tests run a static security scanner over every installable registry bundle (`/r/*.json` and `core.json`) blocking `eval`, `new Function`, `dangerouslySetInnerHTML`, `document.cookie`, `sendBeacon`, `XMLHttpRequest`, path traversal (`..`), absolute targets, and unexpected external URLs.
- Syntax highlighting renders plain React elements without `dangerouslySetInnerHTML`.
- Only three preference keys are stored locally in `localStorage` (`tacto-theme`, `tacto-feel`, `tacto-muted`), with a one-click **Clear local data** control in `/docs#privacy`. Tacto Cloud access and refresh tokens are never stored in `localStorage`; they exist only inside first-party HttpOnly cookies while an optional cloud session is active.

## Disclosure

We aim to acknowledge reports within 7 days and notify you once a fix is published. Please refrain from public disclosure until then.
