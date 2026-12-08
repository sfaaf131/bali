# Tacto `v2.0.0-rc.1` — Release Readiness Report

- **Date:** 2026-12-08
- **Release Candidate Branch:** `tacto-zenith` (branched from `main` `bb07f55`; `main` untouched pending owner approval)
- **Backup Branch Intact:** `backup/pre-sync-20261208-004926` (`b5e71ab`)
- **Production Deployment Currently Live (`main` `bb07f55`):** `https://bali-six-ebon.vercel.app/`
- **Payments / Stripe Status:** Explicitly deferred (no live checkout, no Stripe keys, no charges).

## Final Release Verdict

**A. READY FOR PUBLIC OPEN-SOURCE LAUNCH, PAYMENTS DEFERRED.**

*Rationale:* Every mandatory engineering, visual, accessibility (WCAG 2.2 AA), privacy, security (strict CSP), open-source licensing, and cross-agent MCP gate passed on fresh local production-equivalent builds, with zero unresolved critical/high vulnerabilities and honest boundaries separating shipped open-source features from deferred LLM/Stripe commercial features.

---

## 1. What Was Inspected & Changed in Project Zenith

- **Zero-flash dark mode under strict CSP:** Added external `/theme-init.js` loaded synchronously in `index.html` (`script-src 'self'`, zero inline scripts), excluded from Vercel SPA rewrites with 1-hour cache. Verified `data-theme="oscuro"` + `.dark` applied before first paint with 0 CSP errors.
- **Cross-studio cohesion (`/dna` ↔ `/create` ↔ `/lab`):** Added `"Compilar en Create →"` from `/dna` (applying `?skin=&mode=` cleanly), `"Abrir bloques en Lab"` from `/create`, smooth hash scroll on `/dna#mcp`, and proper Spanish sentence-casing in `src/platform/compiler.ts`.
- **WCAG 2.2 AA mobile touch targets:** Upgraded Tacto Vision to distinguish WCAG 2.2 AA (`< 24px` error) vs comfort (`24–31px` warning) and measure `<input type="range">` by its enclosing `<label>`. Fixed all 24 mobile `< 24px` targets discovered across `/`, `/create`, and `/lab` (`.card-name`, `.lab-slot-name`, `.create-sec-name`, `.create-sec-title`, `.tb-kpi-seg button`) and refined responsive header spacing at `1024–1280px`.
- **Commercial boundaries (Stripe deferred):** Added typed `src/platform/billing-provider.ts` (`entitlementsForPlan`, `DEFERRED_BILLING_PROVIDER`), `docs/STRIPE_CHECKLIST.md`, `.env.example`, and an honest Open Source vs. Future Tacto Cloud section on `/open-source` (zero fake checkout controls).
- **Open-source release files:** Added root `CHANGELOG.md`, `ROADMAP.md`, polished `README.md`, and international X launch kit in `.tacto-mission/zenith/LAUNCH_X_ZENITH.md`.
- **Preserved untouched:** Protected files (`src/blocks/ContextMeter.tsx`, `src/blocks/ToastStack.tsx`, `src/blocks/BurstLike.tsx`, `src/vendor/bencho/*`) and legacy pre-existing files (`src/ui/Studio.tsx`, `src/ui/Versus.tsx`, `src/studio.css`, currently unimported and tree-shaken out of `dist/`).

---

## 2. Route Verification Matrix (Desktop 1440×900 & Mobile 390×844 + 10-Width Matrix)

| Route | Title | axe-core | Overflow (320–2560 px) | CSP / Console Errors | Status |
| --- | --- | --- | --- | --- | --- |
| `/` | Tacto — bloques React open source… | 0 | 0 | 0 | Verified |
| `/bloques` | Bloques — Tacto | 0 | 0 | 0 | Verified |
| `/create` | Tacto Create — Tacto | 0 | 0 | 0 | Verified |
| `/lab` | Tacto Lab — Tacto | 0 | 0 | 0 | Verified |
| `/dna` | Tacto DNA y MCP — Tacto | 0 | 0 | 0 | Verified |
| `/b/tactile-dial` (+ all 121 `/b/:slug`) | `<Block> — Tacto` | 0 | 0 | 0 | Verified (121/121) |
| `/sonidos` | Sonidos — Tacto | 0 | 0 | 0 | Verified |
| `/docs` | Documentación — Tacto | 0 | 0 | 0 | Verified |
| `/open-source` | Open source — Tacto | 0 | 0 | 0 | Verified |
| `/novedades` | Novedades — Tacto | 0 | 0 | 0 | Verified |
| `/ruta-inexistente` | Página no encontrada — Tacto | 0 | 0 | 0 | Verified |
| `POST /api/mcp` (9 read-only tools) | JSON-RPC 2.0 | N/A | N/A | 0 | Verified locally & 9 tools live on `main` |
| `POST /api/engine` | JSON API | N/A | N/A | 0 | Verified (`compile-spec` $0, `generate` 503 unconfigured) |

---

## 3. Evidence-Based Quality Scorecard (23 Dimensions)

*Diagnostic assessment grounded in measured evidence. No dimension inflated past verified scope.*

| Dimension | Score | Evidence / Basis | Remaining Limitation |
| --- | --- | --- | --- |
| Visual design | 9.5/10 | Alabaster/Obsidian precision hardware identity verified via screenshots across all routes | Subjective polish can always evolve |
| Brand identity | 9.5/10 | Distinct from Bencho & generic AI templates; fresh 1200×630 `public/og.png` | Trademark check for "Tacto" pending owner |
| Product cohesion | 9.5/10 | Unified `/create` ↔ `/dna` ↔ `/lab` ↔ `/bloques` ↔ `/sonidos` workflows | Legacy unused `Studio.tsx`/`Versus.tsx` remain on disk |
| Core functionality | 9.5/10 | 121 interactive blocks, Undo/Redo compiler, Lab URL export, 9 MCP tools | Multi-page spec export emits first page only |
| Component quality | 9.5/10 | 5 original flagship blocks + 121/121 verified in Chromium; clean `tsc` portability | Retired `ContextMeter.tsx` kept protected |
| AI generation | 7.5/10 | Real `TactoSpec v1` compiler ($0), `ai-engine.ts` router & bounded loop tested | Live LLM provider adapter awaits `TACTO_AI_API_KEY` |
| Design intelligence | 9.5/10 | Strict W3C DTCG 2025.10 DNA, 5 presets, 5 recipes, real WCAG/spring validator | Multimodal VLM critique awaits live API key |
| External AI interoperability | 9.5/10 | Stdio + live Vercel Streamable HTTP `/api/mcp` (9 tools), `AGENTS.md`, `catalog.json`, `llms.txt` | Editor skill package still in development |
| Developer experience | 9.5/10 | Clean `shadcn` bundles, `.env.example`, `npm test`, `npm run vision`, `npm run upgrade-audit` | Requires Node 22.13+ / 24 for `registry` & `test` |
| Mobile experience | 9.5/10 | 80/80 renders across 10 widths (320–2560 px) 0 overflow; 0 WCAG 2.2 AA tap errors | Advisory 24–31 px comfort warnings remain on compact chips |
| Accessibility | 9.5/10 | 0 axe violations across 24 captures + 5 skins light/dark + Lab dark; zero-flash theme | Manual screen-reader pass (VoiceOver/NVDA) not automated |
| Performance | 9.8/10 | Landing `/` 299 KB (20 reqs) desktop / 291 KB (10 reqs) mobile; LCP 56–88 ms; CLS ≤ 0.002 | `/b/folding-bill` lazy-loads 742 KB Three.js (isolated) |
| Security | 9.5/10 | Strict CSP (0 violations), COOP/HSTS/XFO, Origin allowlist, rate limit, SSRF guard, 0 `npm audit` vulns | In-memory rate limit resets per serverless cold start |
| Privacy | 10/10 | 0 third-party requests, self-hosted fonts, 0 telemetry, 0 cookies, local-only storage | Legal Privacy/Terms review needed if Cloud launches |
| Architecture | 9.5/10 | Single-source DNA/compiler/upgrade runtimes with parity tests; clean module boundaries | No database/auth yet (intentional for local-first OSS) |
| Testing | 9.5/10 | 60/60 `npm test`, 2/2 `test:vision`, 24/24 `audit:browser`, 121/121 `audit:blocks`, 80-render matrix | Automated browser tests ran in Chromium only (no FF/WebKit locally) |
| Reliability | 9.5/10 | `RouteBoundary`, `PreviewBoundary`, SSR/storage guards, malformed hash & corrupted storage tests | No remote error aggregation (privacy tradeoff) |
| Open-source readiness | 9.5/10 | MIT `LICENSE`, `README`, `CONTRIBUTING`, `SECURITY`, `CODE_OF_CONDUCT`, `CHANGELOG`, `ROADMAP`, CI | Repo `sfaaf131/bali` still private until owner flips visibility |
| Documentation | 9.5/10 | Accurate docs, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/STRIPE_CHECKLIST.md` | Screenshots in README can be embedded once repo is public |
| Commercial preparation | 8.5/10 | `billing.ts` idempotent ledger, `billing-provider.ts` deferred contract, unit economics modeled | Stripe & accounts intentionally deferred |
| Cost protection | 9.5/10 | Deterministic `$0` editing/Vision, bounded repair loop, per-request & global circuit breaker | Live provider spend telemetry awaits live key |
| Deployment readiness | 9.5/10 | `vercel.json` CSP/rewrites/functions verified locally & on `main`; clean rollback | `tacto-zenith` awaiting merge to `main` |
| Launch readiness | 9.5/10 | Complete English X launch kit, fresh OG image, zero unverified claims | Owner approval on domain, repo visibility & copyright holder |

---

## 4. Verification Commands Executed

```bash
npm run registry && git diff --exit-code public/r public/llms.txt public/llms-full.txt public/robots.txt public/sitemap.xml scripts/*-runtime.mjs
npm test                      # 60/60 pass (registry + unit + 9-tool MCP stdio & HTTP + engine)
npm run test:vision           # 2/2 pass (SSRF guard + flawed vs repaired Chromium proof)
npm run benchmark:consistency # 18 Chromium renders (A: 17e/29w -> C: 0e/0w)
npm run lint                  # 0 errors, 1 warning (protected ContextMeter.tsx)
npm run build                 # exit 0, 0 data:font/ in dist/assets/*.css, 0 sourcemaps
npm ci --dry-run              # exit 0, 0 lockfile drift
npm audit                     # 0 vulnerabilities (13 prod deps: MIT / ISC / OFL-1.1)
npm run audit:browser         # 24/24 captures, 0 errors, 0 axe, 0 external reqs, 12 titles
npm run audit:blocks          # 121/121 blocks + scenarios + light/dark axe under exact vercel.json CSP
```

---

## 5. Deployment, Rollback & Deferred Work

- **Promote `tacto-zenith` to production:** `git checkout main && git merge --ff-only tacto-zenith && git push origin main`
- **Rollback strategy:** `main` remains at `bb07f55`, `backup/pre-sync-20261208-004926` remains at `b5e71ab`; revert with `git revert` or promote previous Vercel deployment.
- **Stripe deferred work:** See `docs/STRIPE_CHECKLIST.md` — requires owner approval for pricing, Stripe account/products, server-side webhook secret, database-backed entitlements, and legal Terms/Privacy before accepting real payments.
- **Owner decisions required before public announcement:**
  1. Make `sfaaf131/bali` public (or confirm final GitHub org/repo URL).
  2. Confirm production domain (`https://bali-six-ebon.vercel.app` vs custom domain).
  3. Confirm copyright holder in `LICENSE` (`Agustin Saez C. and contributors`) and availability of the name "Tacto".
  4. Optional: delete unimported legacy files (`src/ui/Studio.tsx`, `src/ui/Versus.tsx`, `src/studio.css`) if no longer desired as archive.
