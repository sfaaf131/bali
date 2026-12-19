# Changelog

All notable changes to Tacto. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/). The published summary lives at `/changelog`.

## [2.1.0] - 2026-12-19

### Added
- **Public open-source launch**: the GitHub repository is public and the npx GitHub shortcuts for the CLI, Agent Skill, and MCP stdio work directly.
- **Optional Tacto Cloud foundation (feature-flagged off by default)**: a same-origin `/api/cloud` boundary backed by Supabase Auth and Postgres — email/password sign-up and sign-in with PKCE confirmation, rotating first-party `HttpOnly` `SameSite=Strict` cookies, private saved design specs under row-level security with optimistic revisions, self-service account deletion with password re-authentication, an idempotent SQL credit ledger (daily/monthly caps, global provider-spend cap, immutable refunds), read-only billing status, and the `/cloud` route. Stripe checkout/portal/webhooks and managed LLM generation remain inactive, and the public catalog, registry, CLI, and MCP still work with zero accounts.
- **Recipe-level CLI and MCP guidance**: `tacto recipes`, `tacto recipe <id>`, `tacto add --recipe <id>`, `get_layout_recipe` returning an install command, and `export_design_context` accepting `recipeId` alone all use the same `recipes.json`/`LAYOUT_RECIPES` source and validate every slug against the catalog.
- **Portable Cloud export**: `POST /api/cloud { action: "export-spec" }` compiles an owned saved spec into `src/App.tsx`, `src/tokens.css`, `tacto.spec.json`, `tacto.dna.json`, and `AGENTS.md` plus its install command; `/cloud` shows the bundle with copy/download actions.
- **Consumer Tacto Vision**: `tacto vision --url <url>` and the `tacto-vision` bin now ship with the package. Playwright and `@axe-core/playwright` load lazily from the target project (documented as optional peers), and the default DNA file resolves relative to the package instead of the working directory.
- **Prerendered route HTML and real 404s**: `build` emits per-route HTML shells (111 block pages, docs, cloud, changelog, catalog, aliases) with route-specific title, description, canonical and og:url, plus a noindex `404.html`; Vercel `cleanUrls` serves them directly and returns HTTP 404 for unknown paths (no catch-all SPA rewrite).
- **Release coherence and CI hardening**: unified version `2.1.0` across package, lockfile, changelog, server card, catalog, recipes, DNA and MCP serverInfo; CI uses `check:registry` (catching untracked generated files), timeouts, Dependabot and `verify` includes SQL probes.
- **Third hardening pass**: Vision normalizes CJS/ESM browser dependency namespaces for `npx` consumers and widens optional peer ranges; the registry scanner preserves regex literals (no false negatives after `[/*]` classes); CLI rejects unknown flags before mutating commands (`--dryrun` safe); MCP protocol accepts `2025-06-18`; packaging closure test verifies every shipped runtime import; browser a11y and UX fixes include visible block H1, mobile catalog toolbar stacking, stable focus/live regions in catalog and Cloud, visible loading spinner, and Vision `--allow-origin` documentation.
- **Shared flagship membership**: the 33 featured blocks are curated once in `src/blocks/showcase-data.ts` and applied identically across the homepage, `tacto list --flagship` and MCP `search_components` with `flagshipOnly`; the undocumented +0.5 flagship ranking bonus is removed from both search implementations so results stay honest.
- **Recipe navigation**: a native recipe select in the catalog toolbar and `?recipe=` deep links filter the catalog to each layout recipe's recommended blocks, with grid spec, breakpoints, composition rules and anti-patterns in an expandable panel; the serializer preserves `cat`, `q` and `recipe` through every transition.
- **Tailwind v4 live aliasing**: `get_design_system` and `tacto dna --format tailwind` emit `@theme` entries that alias the runtime CSS variables with hex fallbacks, so consumer utilities track token overrides and dark-mode flips instead of freezing install-time hexes.

### Security
- **Public-catalog privacy claims scoped for optional cloud**: README, SECURITY, ARCHITECTURE, ROADMAP, skill docs, and the privacy panel now state that the zero-cookie/zero-account guarantee applies to the public catalog and installable blocks; optional Tacto Cloud is off by default, keeps Supabase keys and tokens off the browser, uses first-party `HttpOnly` `SameSite=Strict` cookies only when enabled and authenticating, and `/api/cloud` inherits the hardened origin/CSRF/size/rate-limit transport guard.
- `export_design_context` rejects foreign registry origins instead of laundering caller-chosen supply-chain instructions through the server's authority.
- `tacto add`/`info` refuse plaintext HTTP origins outside localhost, closing a MITM path into executable project files.
- Tacto Vision strips terminal control characters from every page-controlled string before they reach the report or the repair prompt, quotes page output as untrusted data, and now resolves subresource hostnames via DNS — wildcard-DNS names resolving to loopback, private or link-local space receive the same verdict as the literals, closing the SSRF tunnel (fail-closed on mixed answers; time-based rebinding documented as residual).
- Compiled `AGENTS.md` fences the original caller prompt as untrusted data with backticks neutralized, so hostile prompts cannot masquerade as compiler instructions.

### Fixed
- **Launch polish and second hardening pass**: README gains live-link badges, prerequisites for shadcn projects (`components.json` and `@/` alias), a product preview, and accurate attribution pointers; SECURITY/CODE_OF_CONDUCT/AGENTS/SKILL claim only what ships; the package has zero runtime dependencies and `tacto skill` rejects dangling symlinks; Vision applies its host/WebSocket policy at browser-context level (popups included) and loads optional browser deps lazily from the consumer project; `/api/mcp` rejects unsupported `MCP-Protocol-Version` values per spec; the registry scanner now catches WebSocket URLs, traversal variants and preserves strings while ignoring comments, and the builder deletes stale orphan bundles; `resolveSiteOrigin` centralizes `TACTO_URL`/Vercel/canonical origin across Vite, registry, Vision, OG and API guards; sign-out revokes the upstream session even when only the refresh cookie survives; Combobox refocus keeps an in-range active option; and the site fixes Suspense loading announcements, nested button/label markup, inactive tab `aria-controls`, and unnamed scroll regions.
- **Release audit hardening (23 findings)**: session refresh cookies now survive failing actions after rotation; the registry security scanner covers additional sinks, protocol-relative URLs and every bundled file type, and runs during `npm run registry`; Tacto Vision blocks DNS-resolved IPv6 loopback and WebSocket traffic; the JSON node guard admits valid spec payloads; lazy-route hash scrolling, vendored preview accessibility patches, Combobox selection state, and Footer reduced-motion transitions are fixed; `/cloud` boot/CRUD drops extra round trips; SQL definer functions use an empty `search_path`, revoke schema CREATE, and stop returning internal provider spend; Vercel function payloads are scoped per endpoint; `DEFAULT_ORIGIN` and `SKINS` are single-sourced; PostgreSQL migration probes, cloud UI sign-up/exchange coverage, a registry-sync gate and a zero-match audit guard are executable; Node floor, rate-limit documentation and stale axe counts are aligned.
- `validateSpec` reports structured issues for malformed section shapes and missing constraints instead of throwing bare `TypeError`s; `set-dna` radius patches can no longer produce specs that fail their own validator; RangeSlider clamps `gap` to an achievable interval when it meets or exceeds `max`; Combobox no longer drives its active option index negative on empty results.
- Registry packaging hardening sweep: dependency detection now covers `export … from` re-exports, the stale-specifier guard catches `.tsx` and both quote styles, and image embedding fails loudly on references that would ship as broken root-relative URLs.
- Catalog search writes the URL at most once per typing pause (filtering stays instant) and a pending write can no longer resurrect a query cleared within the debounce window; discrete edits resolve against live params so no stale key is ever resurrected.
- MCP `get_component` strips embedded image bytes from tool responses (install bundles keep them verbatim) — image-compare drops from ~290 KB to 14 KB per call.
- SpringSwitch controls expose proper accessible names (the jsx-a11y plugin's first catch); Dialog Escape closure and focus restoration are asserted in the browser audit; `applySpecPatch` throws on unknown operations and invalid section kinds instead of silently bumping revisions.
- CLI and MCP search share one folding/scoring implementation (`scripts/catalog-search.mjs`) instead of two copies drifting apart; dead `roving` shim and `freeCount` exports removed.

- **Post-launch hardening series**: MCP install guidance now matches the files each bundle actually ships; `tacto audit --dir` analyzes the requested directory instead of the caller's cwd; page-less design specs are rejected by validation; Tacto Vision rejects empty viewport selections instead of passing while measuring nothing; chart hovers clear correctly when series shrink; Tacto Upgrade treats `animation: none` as disabled regardless of whitespace; explicit `--origin` flags win over environment variables in CLI-driven MCP sessions; the mobile menu no longer traps focus at desktop widths and 404 pages emit correct `noindex` metadata; dark-mode status labels and combobox active options meet contrast and visibility requirements; generated apps start with the requested theme and spring instead of always booting light and elastic; public onboarding stays registry-first with no account setup; and workbench previews mount with their real entrance animations restored (a motion v15 `PresenceChild` memoization freeze had been silently killing every mount animation inside the preview subtree).
- Copied blocks now survive degenerate numeric props: LineChart, BarChart, RangeSlider and Pagination clamp non-finite, zero and negative input instead of throwing or emitting NaN geometry, verified by a boundary-render harness covering range edges, zero, negatives and NaN for every shipped numeric block.
- The compiler contract is explicit about single-page output: multi-page specs are rejected with a dedicated `SPEC_MULTI_PAGE` validation error instead of silently losing pages, emission fails cleanly on page-less specs, and DNA attributes, geometry numerics, slugs and catalog path segments are escaped or coerced at emission for specs that bypass validation.
- `tacto list --origin` filters by catalog origin instead of being silently ignored, and CLI errors emit structured JSON for every command when `--json` is passed.
- Tacto Vision subresource policy confines loopback to loopback targets, so remotely audited pages can no longer issue blind requests to services on the operator's machine; `.env` is now gitignored as `.env.example` always instructed.
- Block detail pages defer the registry bundle fetch until the source is actually opened or copy intent is shown, share one promise per block per session, and catalog cards are memoized so search keystrokes no longer re-render all 111 live previews.
- Runtime mirror generation now fails the build when a cross-import lacks a rewrite pair, instead of emitting unresolvable `.ts` specifiers, and the Bencho vendor pin (`src/vendor/bencho/UPSTREAM.md`) inventories every intentional local accessibility modification with a resync procedure.
- Registry packaging now detects dynamic imports, ships the required `@types/three` dev dependency for folding-bill, and keeps `react`/`react-dom` as consumer-provided peer runtimes instead of forcing exact copies into applications.
- Catalog and MCP origin filtering now report the real upstream origin of each block instead of labeling all 111 as Tacto; Bencho blocks now include complete usage, motion, accessibility, and avoidance guidance in structured metadata and `llms-full.txt`.
- Third-party license grouping now preserves the combined Magic UI and ibelick attribution for border-beam.
- Block workbench previews remain inside a 320 px mobile viewport: the stage grid no longer sizes itself to oversized demo content, vendor demos scale down appropriately, and every block page now has an automated mobile overflow regression check.
- Keyboard parity in vendored interactive blocks: slide-to-confirm, card-swap, heat-word, image-compare, magnetic-select, picker, emoji-reactions, stacked-bars, time-scrubber and wake-slider now expose complete focus, activation, arrow, Home/End and Escape behavior where applicable. This accessibility-only vendor correction is explicitly allowed by `AGENTS.md`.
- Disclosure focus management in liquid-create, asset-swap, seek and action-node; removed an inert More options control from huddle; curated figma-comment and apple-invites now preserve or restore focus correctly.
- Registry demo photography is embedded directly in installable bundles so copied blocks do not reference missing `/lab` or `/crowd` assets.
- Malformed JSON bodies rejected at the transport edge now return a precise 400 parse error instead of a misleading 413 size error.
- Tacto Vision no longer counts visually hidden skip links or disabled controls as active pointer targets, while preserving its tap-target checks for actionable controls; footer, logo, quickstart tabs, and prompt-model controls now meet the 32 px comfort target in mobile layouts.
- Every installable registry bundle, including first-party blocks and the shared core, now ships `components/tacto/LICENSES.txt` with the complete Tacto MIT license plus upstream copyright notices; `/licenses.txt` is now the full canonical license file instead of third-party notices alone.

## [2.0.0] - 2026-12-09

### Added
- **100% English launch**: site interface, all 111 live block demos, catalog metadata, documentation, `llms.txt`, `llms-full.txt`, `catalog.json`, MCP server, API errors, and Open Graph image.
- **Ordered, flush CSS Grid gallery**: 111 curated MIT blocks (37 × 3 desktop; 33 = 11 × 3 on Home) eliminating ragged column endings and orphan cards.
- **Editorial visual identity**: Bricolage Grotesque display typography paired with Geist body copy, left-aligned asymmetric hero, 3-tier radius hierarchy, custom geometric UI icons, Lenis smooth scroll, and View Transitions theme switching.
- **Redesigned `/docs`**: sticky scroll-spy sidebar, WAI-ARIA arrow-key tablists and radiogroups, interactive spring workbench, light/dark token snippets, and dedicated `#privacy` section with one-click local storage clear.
- **Security & quality gates**: static security scanner across all 112 registry bundles, hardened HTTP + stdio MCP guards (32 KB cap, prototype-pollution & nesting checks, exact origin allowlist without wildcards, API CSP `default-src 'none'`), IPv4-mapped IPv6 SSRF protection in Tacto Vision, TypeScript `strict: true`, and `oxlint --deny-warnings` (0 warnings).
- **Performance & SEO**: automatic critical font `<link rel="preload">` injection, instant LCP hero paint, cached footer canvas color, dynamic per-route metadata/canonical/`noindex`, `manifest.webmanifest`, and CSP-clean JSON-LD structured data.

### Removed
- Retired 24 low-signal or clashing blocks (`burst-like`, `rank-bars`, `gauge`, `heatmap`, `donut-chart`, `dot-field`, `grid-beams`, `word-rotate`, `split-reveal`, `spotlight-cards`, `section-hero`, `section-cta`, `section-features`, `glow-card`, `rating`, `count-ticker`, `skeleton`, `stepper`, `flow-lines`, `aurora`, `section-footer`, `dynamic-island`, `animated-beam`, `orbiting-circles`).
- Removed unused routes/files (`CreateStudio`, `DnaStudio`, `Lab`, `OpenSource`, `Sounds`, `Studio`, `Versus`, `lib/lab`, `lib/projects`, `studio.css`, `@fontsource/inter`) and pruned dead CSS across all stylesheets.

## [1.0.0] - 2026-12-08

### Added
- Open-source MIT release with self-hosted fonts and zero third-party requests.
- Strict CSP, HSTS, SRI on `/theme-init.js`, and Open Graph metadata.
- Exact npm dependency inference in `/r/*.json` and JSX highlighting without `dangerouslySetInnerHTML`.

## [0.4.0] - 2026-12-07

### Changed
- Expanded the catalog with 43 standalone MIT blocks under unified dark/light tokens and workbench block pages with on-demand source loading.

## [0.2.0] - 2026-12-07

### Added
- Expanded catalog with Data, Text, Backgrounds, Effects, and Sections categories plus shadcn-compatible `/r` registry and `/llms-full.txt`.

## [0.1.0] - 2026-12-07

### Added
- Initial 15 interactive React blocks, unified spring presets, light/dark themes, Ctrl K palette, and `/llms.txt`.
