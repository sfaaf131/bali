const entries = [
  { v: '2.1.0', iso: '2026-12-19', date: 'December 19, 2026', title: 'Tacto Cloud foundation & open-source launch', items: [
    'Optional Tacto Cloud foundation, feature-flagged off by default: a same-origin /api/cloud boundary with Supabase Auth (PKCE email confirmation, rotating HttpOnly SameSite=Strict cookies), private saved specs under row-level security with optimistic revisions, self-service account deletion, an idempotent SQL credit ledger, and read-only billing status. Stripe and managed generation remain inactive.',
    'The public catalog keeps zero cookies, zero analytics, and zero third-party browser requests; privacy copy now scopes those guarantees precisely for the optional cloud layer.',
    'Open-source launch: the repository is public, so npx GitHub shortcuts for the CLI, Agent Skill, and MCP stdio work directly with no access caveats.',
    'PostgreSQL migration probes, Chromium cloud-route flows, and axe WCAG 2.2 AA checks for /cloud back every release.',
    'Release audit hardening: session refresh cookies survive failed actions, the registry security scanner covers new sinks and URL forms during builds, Vision blocks IPv6 loopback DNS and WebSockets, cloud boot/CRUD drops extra round trips, SQL definer hardening and repeatable PostgreSQL probes land, and the Node floor, rate-limit docs and stale axe counts are aligned.',
    'Recipe-level CLI/MCP guidance (tacto recipes, recipe <id>, add --recipe <id>; MCP export_design_context accepts recipeId alone and get_layout_recipe returns the install command), portable Cloud spec export (AGENTS.md brief, generated files, copy/download), and consumer-packaged Tacto Vision (tacto vision with lazy optional Playwright/Axe dependencies).',
    'Launch polish and second hardening pass: README badges, prerequisites and preview image; accurate SECURITY and Code of Conduct; a zero-runtime-dependency package; context-level Vision policy for popups; dangling-symlink-safe skill installs; strict MCP protocol negotiation; stronger registry scanning with orphan cleanup; centralized origin resolution; refresh-cookie sign-out revocation; Combobox refocus and browser accessibility fixes.',
    'Third pass: prerendered per-route HTML shells and a real 404.html (per-route metadata for crawlers/social cards); unified 2.1.0 version across package, changelog, server card, catalog and MCP; CI uses check:registry, timeouts and Dependabot; Vision CJS/ESM dependency normalization for npx consumers; regex-aware registry scanner; unknown CLI flags rejected; MCP protocol 2025-06-18; visible block H1, mobile catalog toolbar, focus/live-region and loading-spinner UX fixes.',
    'Final exhaustive launch audit: canonical/robots normalized for trailing-slash and case-variant routes; shared alias routes and dynamic home counts; strict prerender metadata with a post-build HTML gate; inert catalog previews with pointer overlay; reduced-motion support across canvas/spring demos; AA accent text and focus rings; always-focusable Copy for agent CTA; spring inspector only for own blocks; single 2.1.0 changelog entry; Cloud export focus handoff; accurate docs Tailwind fallbacks; nested-template-safe registry scanner; strict spec/name/typography validation; Vision popup host allowlist, strict flag values, sanitized one-line page strings, and npm-symlink-safe bin; fail-closed global spend cap; Palette modal shortcut containment; tacto-mcp --help/--origin.',
  
    'One flagship membership shared across the homepage, CLI and MCP: 33 blocks curated in a single source, with the hidden ranking bonus removed so search stays honest.',
    'Layout recipe navigation in the catalog: pick a recipe from the toolbar (or land via ?recipe=) to browse its recommended blocks with grid, breakpoint and composition guidance.',
    'Tailwind v4 integration deepened: the exported @theme now aliases the live runtime tokens, so consumer utilities track theme flips and overrides instead of freezing hex values at install time.',
    'Agent-facing surfaces hardened against injection: MCP export no longer accepts foreign registry origins, the CLI refuses plaintext HTTP installs outside localhost, Tacto Vision strips terminal control characters from page-controlled strings and confines DNS-resolved loopback and private addresses, and compiled AGENTS.md files fence the caller prompt as untrusted data.',
    'Catalog search now writes the URL once per typing pause instead of per keystroke, and MCP component responses strip embedded image bytes (one block drops from ~290 KB to 14 KB per call) while install bundles keep them verbatim.',
    'jsx-a11y linting is enabled and immediately paid off: switch controls in spring-switch expose proper accessible names. Dialog Escape behavior, spec-patch rejection and every add-section kind now have regression coverage.',
  
    'Fifteen launch corrections across MCP guidance, CLI audit targeting, spec validation, Tacto Vision, chart hovers, dark-mode contrast, generated-app defaults, public onboarding, and the restoration of every mount animation inside the workbench preview.',
    'Copied blocks survive degenerate numeric props: LineChart, BarChart, RangeSlider and Pagination clamp invalid input instead of throwing or emitting NaN, with a boundary-render harness guarding every numeric block.',
    'The compiler rejects multi-page specs explicitly instead of losing pages silently, and escapes or coerces DNA, geometry, slug and path values at emission.',
    'Block pages defer source loading until first use, catalog cards are memoized against search keystrokes, Vision loopback subresources are confined, and the Bencho vendor pin inventories every local accessibility modification.',
  ] },
  { v: '2.0.0', iso: '2026-12-09', date: 'December 9, 2026', title: 'Tacto 2.0: 111 polished MIT blocks, 100% English & flush grid', items: [
    'Curated catalog refined to 111 high-craft MIT React blocks with unified theming and complete third-party notices in /licenses.txt.',
    '100% English interface, live block demos, documentation, llms.txt, catalog.json, MCP server, and Open Graph card.',
    'Ordered, flush 3-column desktop CSS Grid (37 × 3 exact) eliminating uneven column endings and orphan cards.',
    'Editorial typography pairing Bricolage Grotesque for headings with Geist for body copy, left-aligned asymmetric hero, custom geometric site icons, Lenis smooth scroll, and View Transitions theme switching.',
    'Redesigned /docs with sticky scroll-spy navigation, WAI-ARIA keyboard controls, interactive spring workbench, and dedicated #privacy section with one-click local storage wipe.',
    'Automated static security scanner across all registry bundles plus hardened HTTP and stdio MCP endpoints (32 KB cap, prototype-pollution and nesting guards, exact origin validation, API CSP).',
    'Canonical English design-system values (light/dark, calm/elastic/snappy, compact/balanced/spacious) across public DNA, compiler, MCP, and preference storage, while continuing to accept legacy Spanish aliases for backward compatibility.',
    'Strict TypeScript (strict: true), zero-warning oxlint (--deny-warnings), critical font preloads, JSON-LD structured data, dynamic per-route SEO metadata, and continuous 111/111 Chromium CSP & WCAG 2.2 AA verification.',
  ] },
  { v: '1.0.0', iso: '2026-12-08', date: 'December 8, 2026', title: 'Open-source MIT release', items: [
    'Published under the MIT license with self-hosted fonts and zero third-party requests.',
    'Added strict Content-Security-Policy, HSTS, SRI on theme-init.js, and Open Graph metadata.',
    'Added exact dependency inference in the shadcn-compatible registry and JSX syntax highlighting without dangerouslySetInnerHTML.',
  ] },
  { v: '0.4.0', iso: '2026-12-07', date: 'December 7, 2026', title: 'Workbench block pages & expanded MIT catalog', items: [
    'Expanded the catalog with 43 standalone interactive MIT blocks unified under Tacto dark/light tokens.',
    'Introduced the workbench preview page with responsive width toggles, dark surface testing, and on-demand code loading.',
  ] },
  { v: '0.2.0', iso: '2026-12-07', date: 'December 7, 2026', title: 'Expanded catalog, registry & llms-full.txt', items: [
    'Added Data, Text, Backgrounds, Effects, and Sections categories.',
    'Shipped the shadcn-compatible /r registry and full-code /llms-full.txt index for coding agents.',
  ] },
  { v: '0.1.0', iso: '2026-12-07', date: 'December 7, 2026', title: 'First release', items: [
    'Initial 15 interactive React blocks across Agents, Inputs, Feedback, and Navigation.',
    'Unified spring motion system with Calm, Elastic, and Snappy presets.',
    'Light and dark themes, Ctrl K command palette, and /llms.txt.',
  ] },
]

const next = ['Interactive state-machine coverage for every own block', 'MCP-driven spec editing']

export default function Changelog() {
  return (
    <section className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="eyebrow-label">Changelog</span>
        <h1 className="display">What changed and what is next</h1>
        <p className="lead">New blocks, library improvements, and upcoming milestones.</p>
      </header>
      <div className="wrap narrow release-list">
        {entries.map((e) => (
          <article key={e.v} className="log">
            <header><span className="tag">v{e.v}</span><time dateTime={e.iso}>{e.date}</time></header>
            <h2 className="h3">{e.title}</h2>
            <ul>{e.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </article>
        ))}
        <article className="log">
          <header><span className="tag" data-tier="soon">In progress</span></header>
          <h2 className="h3">Coming next</h2>
          <ul>{next.map((i) => <li key={i}>{i}</li>)}</ul>
        </article>
      </div>
    </section>
  )
}
