# Changelog

All notable changes to Tacto. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/). The published summary lives at `/changelog`.

## [Unreleased]

### Fixed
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
