import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { FEELS, useFeel, type FeelName } from '../lib/feel'
import Code from '../ui/Code'
import { CopyButton, FeelPicker } from '../ui/bits'
import { onRovingKey } from '../ui/roving'
import { IcoBot, IcoFile, IcoPlug, IcoScale, IcoShield, IcoTerminal } from '../ui/icons'
import { SpringCurve } from '../ui/widgets'
import { blocks } from '../blocks'

const sections = [['start', 'Quick start'], ['agents', 'Agents & MCP'], ['motion', 'Motion system'], ['theme', 'Theme & tokens'], ['privacy', 'Privacy & security'], ['license', 'MIT license']] as const
const tokens = ['bg', 'surface', 'card', 'ink', 'muted', 'line', 'accent', 'ok', 'bad']
const storageKeys = ['tacto-theme', 'tacto-feel', 'tacto-muted']
const tools = [
  ['search_components', 'Search blocks by text, category, or origin.'],
  ['get_component', 'Returns source code, dependencies, and usage rules for a block.'],
  ['get_design_system', 'Exports design tokens in W3C DTCG, CSS, or Tailwind v4.'],
  ['get_layout_recipe', 'Returns a curated layout recipe with grid and breakpoints.'],
  ['inspect_design_consistency', 'Checks WCAG contrast and spring stability for a token set.'],
  ['export_design_context', 'Generates a complete Markdown brief for a coding agent.'],
  ['compile_design_spec', 'Compiles an intent into a validated TactoSpec and files.'],
  ['validate_design_spec', 'Validates a TactoSpec against the real block catalog.'],
  ['audit_existing_css', 'Statically audits existing CSS and TSX against Tacto tokens.'],
]
const resources = ['tacto://catalog', 'tacto://recipes', 'tacto://llms', 'tacto://dna/tacto', 'tacto://dna/cobalto', 'tacto://dna/bosque', 'tacto://dna/chicle', 'tacto://dna/lima']

function clearTactoStorage() {
  try {
    for (const key of Object.keys(window.localStorage)) if (key.startsWith('tacto-')) window.localStorage.removeItem(key)
  } catch { /* storage unavailable */ }
}

function CopyLine({ text, prompt }: { text: string; prompt?: boolean }) {
  return <div className="command">{prompt && <span className="command-prompt">$</span>}<code>{text}</code><CopyButton text={text} label="" className="command-copy" /></div>
}

function QuickStart() {
  const origin = window.location.origin
  const tabs = [['cli', 'CLI (shadcn)', `npx shadcn@latest add ${origin}/r/prompt-box.json`], ['http', 'MCP HTTP', `${origin}/api/mcp`], ['stdio', 'MCP stdio', 'node scripts/mcp-server.mjs'], ['llms', 'llms.txt', `${origin}/llms.txt`]] as const
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('cli')
  const current = tabs.find(([key]) => key === tab)!
  return (
    <div className="docs-quick">
      <div className="quickstart-tabs" role="tablist" aria-label="Installation method">
        {tabs.map(([key, label]) => <button key={key} type="button" role="tab" id={`dq-tab-${key}`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} aria-controls="dq-panel" onClick={() => setTab(key)} onKeyDown={(e) => onRovingKey(e, tabs.map(([k]) => k), tab, setTab)}>{label}</button>)}
      </div>
      <div role="tabpanel" id="dq-panel" aria-labelledby={`dq-tab-${tab}`}><CopyLine text={current[2]} prompt={tab === 'cli'} /></div>
    </div>
  )
}

function SpringPreview() {
  const [on, setOn] = useState(false)
  return (
    <button type="button" className="docs-spring" aria-pressed={on} onClick={() => setOn(!on)}>
      <motion.span className="docs-spring-dot" animate={{ x: on ? 188 : 0 }} whileTap={{ scale: 0.92 }} />
      <span className="docs-spring-hint">Click to test the spring</span>
    </button>
  )
}

function Privacy() {
  const { feel, setFeel, theme, toggleTheme, customSpring, setCustomSpring } = useFeel()
  const [cleared, setCleared] = useState('')
  const clear = () => {
    if (feel !== 'elastico') setFeel('elastico')
    if (theme !== 'claro') toggleTheme()
    if (customSpring) setCustomSpring(null)
    clearTactoStorage()
    setTimeout(clearTactoStorage, 120)
    setCleared('Local data cleared')
  }
  return (
    <div className="docs-privacy">
      <div><IcoShield size={18} /><h3>0 cookies & 0 telemetry</h3><p>No accounts, no analytics, and no third-party network calls: all fonts and demo photography are self-hosted on this origin.</p></div>
      <div><IcoFile size={18} /><h3>100% auditable CLI</h3><p>Every <code>.json</code> under <code>/r/</code> is plain readable source code scanned in tests: zero <code>eval</code>, zero obfuscation, and zero outbound network calls.</p></div>
      <div><IcoPlug size={18} /><h3>Strict CSP & SRI</h3><p><code>script-src 'self'</code>, <code>sha384</code> SRI, <code>Referrer-Policy: no-referrer</code>, <a href="/.well-known/security.txt">security.txt</a>, rate limiting, and CSRF & prototype-pollution defenses on <code>/api/mcp</code>.</p></div>
      <div><IcoTerminal size={18} /><h3>Local browser control</h3>
        <p>Only these keys are stored in <code>localStorage</code>:</p>
        <ul>{storageKeys.map((k) => <li key={k}><code>{k}</code></li>)}</ul>
        <button type="button" className="btn btn-sm" onClick={clear}>Clear local data</button>
        <p className="docs-status" role="status">{cleared}</p>
      </div>
    </div>
  )
}

export default function Docs() {
  const [active, setActive] = useState<string>('start')
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (hit) setActive(hit.target.id)
    }, { rootMargin: '-90px 0px -60% 0px' })
    for (const [id] of sections) { const el = document.getElementById(id); if (el) io.observe(el) }
    return () => io.disconnect()
  }, [])
  const origin = window.location.origin
  return (
    <div className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="eyebrow-label">Documentation</span>
        <h1 className="display">Documentation</h1>
        <p className="lead">Install blocks via CLI in seconds, connect your coding agent over MCP, and audit every file before you ship.</p>
      </header>
      <div className="docs-shell">
        <nav className="docs-rail" aria-label="On this page">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined}>{label}</a>)}
        </nav>
        <div className="docs-main">
          <section id="start">
            <h2>Quick start</h2>
            <p>Every block installs as editable source code inside your React repository. The <a href="/r/registry.json">shadcn-compatible registry</a> bundles each block's files and exact npm dependencies.</p>
            <QuickStart />
            <ol className="docs-steps">
              <li>Pick any block in <Link to="/blocks">/blocks</Link> and copy its CLI command.</li>
              <li>Own blocks share the global spring: import the stylesheet and wrap your app once in <code>FeelProvider</code>.</li>
              <li>Self-contained blocks with dedicated CSS work standalone and include their styles and MIT license notice.</li>
            </ol>
            <Code>{`import { FeelProvider } from '@/components/tacto/lib/feel'\nimport '@/components/tacto/blocks.css'\n\n<FeelProvider>\n  <App />\n</FeelProvider>`}</Code>
          </section>

          <section id="agents">
            <h2>Agents & MCP</h2>
            <p>Every block page includes a <b>Copy for agent</b> button with source code, dependencies, and usage constraints. For programmatic tooling, Tacto ships a read-only MCP server covering all {blocks.length} blocks: 9 tools and 8 resources.</p>
            <div className="docs-grid" role="list" aria-label="MCP tools">
              {tools.map(([name, text]) => <div key={name} role="listitem"><code>{name}</code><span>{text}</span></div>)}
            </div>
            <p className="docs-res"><b>Resources:</b> {resources.map((r) => <code key={r}>{r}</code>)}</p>
            <Code>{`// Claude Code, Cursor, Codex, Devin: HTTP\n{ "mcpServers": { "tacto": { "url": "${origin}/api/mcp" } } }\n\n// stdio\n{ "mcpServers": { "tacto": { "command": "node", "args": ["scripts/mcp-server.mjs"] } } }`}</Code>
            <p className="docs-links"><IcoBot size={16} /> <a href="/llms.txt">/llms.txt</a> · <a href="/llms-full.txt">/llms-full.txt</a> · <a href="/r/catalog.json">/r/catalog.json</a> · <a href="/r/registry.json">/r/registry.json</a> · <a href="https://github.com/sfaaf131/bali/blob/main/AGENTS.md" target="_blank" rel="noopener noreferrer">AGENTS.md</a></p>
          </section>

          <section id="motion">
            <h2>Motion system</h2>
            <p>One spring governs the entire interface. Blocks inherit it from the provider, so tuning stiffness or damping keeps every transition cohesive. Try it live:</p>
            <div className="doc-demo"><FeelPicker id="docs" /><SpringCurve /><SpringPreview /></div>
            <div className="doc-table" tabIndex={0} aria-label="Motion presets"><table className="props">
              <thead><tr><th>Preset</th><th>Stiffness</th><th>Damping</th><th>Best for</th></tr></thead>
              <tbody>
                {(Object.keys(FEELS) as FeelName[]).map((f) => <tr key={f}><td>{FEELS[f].label}</td><td>{FEELS[f].stiffness}</td><td>{FEELS[f].damping}</td><td>{f === 'calma' ? 'Productivity tools and dense dashboards' : f === 'elastico' ? 'Consumer apps and interactive demos' : 'Precision controls and data views'}</td></tr>)}
              </tbody>
            </table></div>
            <ul className="docs-rules">
              <li><b>Presses are immediate.</b> Scale drops to 0.96–0.97 with zero delay; spring recovery happens on release.</li>
              <li><b>Entrances travel short distances.</b> Keep offsets between 8 and 18 px so motion reads as responsive, never sluggish.</li>
              <li><b>Exits outpace entrances.</b> Dismissals finish in roughly 180 ms.</li>
              <li><b>Reduced motion first.</b> When <code>prefers-reduced-motion</code> is enabled, displacements and scales collapse to opacity fades.</li>
            </ul>
          </section>

          <section id="theme">
            <h2>Theme & tokens</h2>
            <p>Every installed bundle ships <code>components/tacto/tacto-tokens.css</code> with default light and dark custom properties (triggered by <code>.dark</code> or <code>data-theme="dark"</code>). Override any token in your own stylesheet to match your brand:</p>
            <div className="docs-swatches" role="list" aria-label="Color tokens">
              {tokens.map((t) => <div key={t} role="listitem"><i style={{ background: `var(--${t})` }} /><code>--{t}</code></div>)}
            </div>
            <Code>{`:root {\n  --bg: #ffffff;      /* page background */\n  --surface: #ffffff; /* elevated surfaces */\n  --card: #f2f2f3;    /* gallery cards */\n  --ink: #17181a;     /* primary text & solid buttons */\n  --muted: #60636a;   /* secondary copy */\n  --line: rgba(23, 24, 26, 0.08);\n  --accent: #ff5b22;  /* single brand accent */\n  --ok: #147a4b;\n  --bad: #d8362f;\n}`}</Code>
            <Code>{`[data-theme='dark'] {\n  --bg: #000000;\n  --surface: #1b1b1e;\n  --card: #121213;\n  --ink: #ffffff;\n  --muted: #98989f;\n  --line: rgba(255, 255, 255, 0.09);\n  --accent: #ff6a35;\n  --ok: #3ccf8a;\n  --bad: #ff6b63;\n}`}</Code>
          </section>

          <section id="privacy">
            <h2>Verified privacy & security</h2>
            <p>Tacto does not need to know who you are to work, and every file you install is readable before it runs.</p>
            <Privacy />
          </section>

          <section id="license">
            <h2>MIT license & attributions</h2>
            <p><IcoScale size={16} /> Tacto is published under the MIT license: use it in personal, commercial, and client projects, copy it, and modify it freely. Keep copyright notices when redistributing source files.</p>
            <p>Adapted and imported MIT blocks keep their attribution in <a href="/licencias.txt">/licencias.txt</a>. To report a security issue, use <a href="https://github.com/sfaaf131/bali/security/advisories/new" target="_blank" rel="noopener noreferrer">GitHub private security advisories</a> (<a href="https://github.com/sfaaf131/bali/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a>).</p>
          </section>
        </div>
      </div>
    </div>
  )
}
