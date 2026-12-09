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

const sections = [['inicio', 'Inicio rápido'], ['agentes', 'Agentes y MCP'], ['movimiento', 'Sistema de movimiento'], ['tema', 'Tema y tokens'], ['privacidad', 'Privacidad y seguridad'], ['licencia', 'Licencia MIT']] as const
const tokens = ['bg', 'surface', 'card', 'ink', 'muted', 'line', 'accent', 'ok', 'bad']
const storageKeys = ['tacto-theme', 'tacto-feel', 'tacto-muted']
const tools = [['search_components', 'Busca bloques por texto, categoría u origen.'], ['get_component', 'Devuelve el código, las dependencias y las reglas de un bloque.'], ['get_design_system', 'Exporta la identidad en DTCG, CSS o Tailwind v4.'], ['get_layout_recipe', 'Entrega una receta de disposición lista para usar.'], ['inspect_design_consistency', 'Valida contraste y resorte de una identidad.'], ['export_design_context', 'Genera el contexto completo para tu agente.'], ['compile_design_spec', 'Compila una intención en una TactoSpec y archivos.'], ['validate_design_spec', 'Comprueba que una TactoSpec sea válida.'], ['audit_existing_css', 'Audita CSS existente frente a la identidad.']]
const resources = ['tacto://catalog', 'tacto://recipes', 'tacto://llms', 'tacto://dna/tacto', 'tacto://dna/cobalto', 'tacto://dna/bosque', 'tacto://dna/chicle', 'tacto://dna/lima']

function clearTactoStorage() {
  try {
    for (const key of Object.keys(window.localStorage)) if (key.startsWith('tacto-')) window.localStorage.removeItem(key)
  } catch { /* almacenamiento no disponible */ }
}

function CopyLine({ text, prompt }: { text: string; prompt?: boolean }) {
  return <div className="command">{prompt && <span className="command-prompt">$</span>}<code>{text}</code><CopyButton text={text} label="" className="command-copy" /></div>
}

function QuickStart() {
  const origin = window.location.origin
  const tabs = [['cli', 'CLI (shadcn)', `npx shadcn@latest add ${origin}/r/huddle.json`], ['http', 'MCP HTTP', `${origin}/api/mcp`], ['stdio', 'MCP stdio', 'node scripts/mcp-server.mjs'], ['llms', 'llms.txt', `${origin}/llms.txt`]] as const
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('cli')
  const current = tabs.find(([key]) => key === tab)!
  return (
    <div className="docs-quick">
      <div className="quickstart-tabs" role="tablist" aria-label="Método de instalación">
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
      <span className="docs-spring-hint">Pulsa para probar el resorte</span>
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
    setCleared('Datos locales borrados')
  }
  return (
    <div className="docs-privacy">
      <div><IcoShield size={18} /><h3>0 cookies y 0 telemetría</h3><p>Sin cuentas, sin analítica y sin peticiones de terceros: las tipografías y las imágenes se sirven desde el propio sitio.</p></div>
      <div><IcoFile size={18} /><h3>CLI 100 % auditable</h3><p>Cada <code>.json</code> de <code>/r/</code> es código visible y se escanea en las pruebas: sin <code>eval</code>, sin código ofuscado y sin llamadas de red.</p></div>
      <div><IcoPlug size={18} /><h3>CSP estricta y SRI</h3><p><code>script-src 'self'</code>, SRI <code>sha384</code>, <code>Referrer-Policy: no-referrer</code>, <a href="/.well-known/security.txt">security.txt</a>, límite de peticiones y defensa contra CSRF y contaminación de prototipos en <code>/api/mcp</code>.</p></div>
      <div><IcoTerminal size={18} /><h3>Control local en tu navegador</h3>
        <p>Solo se guardan estas claves en <code>localStorage</code>:</p>
        <ul>{storageKeys.map((k) => <li key={k}><code>{k}</code></li>)}</ul>
        <button type="button" className="btn btn-sm" onClick={clear}>Borrar datos locales</button>
        <p className="docs-status" role="status">{cleared}</p>
      </div>
    </div>
  )
}

export default function Docs() {
  const [active, setActive] = useState<string>('inicio')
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
        <span className="eyebrow-label">Documentación</span>
        <h1 className="display">Documentación</h1>
        <p className="lead">Instala bloques por CLI en segundos, conecta tu agente por MCP y audita la seguridad de cada archivo.</p>
      </header>
      <div className="docs-shell">
        <nav className="docs-rail" aria-label="En esta página">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined}>{label}</a>)}
        </nav>
        <div className="docs-main">
          <section id="inicio">
            <h2>Inicio rápido</h2>
            <p>Los bloques se instalan como código editable en tu proyecto de React. El <a href="/r/registry.json">registro compatible con shadcn</a> incluye las dependencias y los archivos de cada bloque.</p>
            <QuickStart />
            <ol className="docs-steps">
              <li>Elige un bloque en <Link to="/bloques">/bloques</Link> y copia su comando de instalación.</li>
              <li>Los bloques propios comparten el resorte global: importa los estilos y envuelve tu aplicación una vez.</li>
              <li>Los bloques con estilos propios no necesitan <code>FeelProvider</code>: traen sus estilos y el aviso MIT.</li>
            </ol>
            <Code>{`import { FeelProvider } from '@/components/tacto/lib/feel'\nimport '@/components/tacto/blocks.css'\n\n<FeelProvider>\n  <App />\n</FeelProvider>`}</Code>
          </section>

          <section id="agentes">
            <h2>Uso con agentes y MCP</h2>
            <p>Cada ficha tiene un botón <b>Copiar para agente</b> con el código, las dependencias y las reglas del bloque. Para máquinas hay un servidor MCP de solo lectura sobre los {blocks.length} bloques: 9 herramientas y 8 recursos.</p>
            <div className="docs-grid" role="list" aria-label="Herramientas MCP">
              {tools.map(([name, text]) => <div key={name} role="listitem"><code>{name}</code><span>{text}</span></div>)}
            </div>
            <p className="docs-res"><b>Recursos:</b> {resources.map((r) => <code key={r}>{r}</code>)}</p>
            <Code>{`// Claude Code, Cursor, Codex, Devin: HTTP\n{ "mcpServers": { "tacto": { "url": "${origin}/api/mcp" } } }\n\n// stdio\n{ "mcpServers": { "tacto": { "command": "node", "args": ["scripts/mcp-server.mjs"] } } }`}</Code>
            <p className="docs-links"><IcoBot size={16} /> <a href="/llms.txt">/llms.txt</a> · <a href="/llms-full.txt">/llms-full.txt</a> · <a href="/r/catalog.json">/r/catalog.json</a> · <a href="/r/registry.json">/r/registry.json</a> · <a href="https://github.com/sfaaf131/bali/blob/main/AGENTS.md" target="_blank" rel="noopener noreferrer">AGENTS.md</a></p>
          </section>

          <section id="movimiento">
            <h2>Sistema de movimiento</h2>
            <p>Hay un solo resorte para toda la interfaz. Los bloques lo heredan del proveedor, así que un cambio se nota en todas partes y nada queda desparejo. Pruébalo aquí:</p>
            <div className="doc-demo"><FeelPicker id="docs" /><SpringCurve /><SpringPreview /></div>
            <div className="doc-table" tabIndex={0} aria-label="Ajustes de movimiento"><table className="props">
              <thead><tr><th>Ajuste</th><th>Rigidez</th><th>Amortiguación</th><th>Para qué</th></tr></thead>
              <tbody>
                {(Object.keys(FEELS) as FeelName[]).map((f) => <tr key={f}><td>{FEELS[f].label}</td><td>{FEELS[f].stiffness}</td><td>{FEELS[f].damping}</td><td>{f === 'calma' ? 'Herramientas de trabajo y paneles densos' : f === 'elastico' ? 'Productos de consumo y demos' : 'Interfaces de precisión y datos'}</td></tr>)}
              </tbody>
            </table></div>
            <ul className="docs-rules">
              <li><b>Pulsar es inmediato.</b> La escala baja a 0.96–0.97 sin retardo; el rebote ocurre solo al soltar.</li>
              <li><b>Lo que entra viaja poco.</b> Entre 8 y 18 px. Más distancia se lee como lentitud.</li>
              <li><b>Salir es más rápido que entrar.</b> Las salidas duran alrededor de 180 ms.</li>
              <li><b>Movimiento reducido.</b> Si el sistema lo pide, se quitan desplazamientos y escalas y quedan solo los cambios de opacidad.</li>
            </ul>
          </section>

          <section id="tema">
            <h2>Tema y tokens</h2>
            <p>Los bloques propios leen variables CSS. Cámbialas para adaptar los estilos a tus temas claro y oscuro; estos son los valores activos ahora:</p>
            <div className="docs-swatches" role="list" aria-label="Tokens de color">
              {tokens.map((t) => <div key={t} role="listitem"><i style={{ background: `var(--${t})` }} /><code>--{t}</code></div>)}
            </div>
            <Code>{`:root {\n  --bg: #ffffff;      /* fondo de página */\n  --surface: #ffffff; /* superficies */\n  --card: #f2f2f3;    /* tarjetas */\n  --ink: #17181a;     /* texto y botones sólidos */\n  --muted: #60636a;   /* texto secundario */\n  --line: rgba(23, 24, 26, 0.08);\n  --accent: #ff5b22;  /* un solo color de acento */\n  --ok: #147a4b;\n  --bad: #d8362f;\n}`}</Code>
            <Code>{`[data-theme='oscuro'] {\n  --bg: #000000;\n  --surface: #1b1b1e;\n  --card: #121213;\n  --ink: #ffffff;\n  --muted: #98989f;\n  --line: rgba(255, 255, 255, 0.09);\n  --accent: #ff6a35;\n  --ok: #3ccf8a;\n  --bad: #ff6b63;\n}`}</Code>
          </section>

          <section id="privacidad">
            <h2>Privacidad y seguridad verificada</h2>
            <p>Tacto no necesita saber quién eres para funcionar, y cada archivo que instalas se puede leer antes de ejecutarlo.</p>
            <Privacy />
          </section>

          <section id="licencia">
            <h2>Licencia MIT y atribuciones</h2>
            <p><IcoScale size={16} /> Tacto se publica bajo licencia MIT: puedes usarlo en proyectos propios, comerciales y de clientes, copiarlo y modificarlo. Conserva los avisos de copyright cuando redistribuyas el código.</p>
            <p>Los bloques adaptados o importados conservan su aviso en <a href="/licencias.txt">/licencias.txt</a>. Para informar de una vulnerabilidad usa los <a href="https://github.com/sfaaf131/bali/security/advisories/new" target="_blank" rel="noopener noreferrer">avisos de seguridad de GitHub</a> (<a href="https://github.com/sfaaf131/bali/blob/main/SECURITY.md" target="_blank" rel="noopener noreferrer">SECURITY.md</a>).</p>
          </section>
        </div>
      </div>
    </div>
  )
}
