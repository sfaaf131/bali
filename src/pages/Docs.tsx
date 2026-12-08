import { FEELS, type FeelName } from '../lib/feel'
import { BookOpen } from 'lucide-react'
import Code from '../ui/Code'
import { Command, FeelPicker } from '../ui/bits'
import { SpringCurve } from '../ui/widgets'

const toc = [['inicio', 'Primeros pasos'], ['tema', 'Tema y colores'], ['movimiento', 'Sistema de movimiento'], ['sonidos', 'Sonidos'], ['agentes', 'Uso con agentes'], ['licencia', 'Licencia']]

export default function Docs() {
  return (
    <section className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="tag"><BookOpen size={14} /> Documentación</span>
        <h1 className="display">Todo en una página</h1>
        <p className="lead">Instala tu primer bloque y adapta el tema, el movimiento y los sonidos a tu proyecto.</p>
      </header>
      <div className="wrap docs">
        <nav className="toc" aria-label="En esta página">
          <span aria-hidden="true">En esta página</span>
          {toc.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <div className="prose">
          <h2 id="inicio" className="h3">Primeros pasos</h2>
          <p>Los bloques se instalan como código editable en tu proyecto de React. El <a href="/r/registry.json">registro compatible con shadcn</a> incluye las dependencias y los archivos que necesita cada bloque.</p>
          <Command>{`npx shadcn@latest add ${window.location.origin}/r/prompt-box.json`}</Command>
          <p>Para los bloques propios, importa los estilos y envuelve tu aplicación una vez:</p>
          <Code>{`import { FeelProvider } from '@/lib/feel'\nimport '@/blocks/blocks.css'\n\n<FeelProvider>\n  <App />\n</FeelProvider>`}</Code>
          <p>Los bloques importados de Bencho no necesitan <code>FeelProvider</code>: cada instalador trae sus propios estilos y el aviso MIT.</p>

          <h2 id="tema" className="h3">Tema y colores</h2>
          <p>Los bloques propios leen variables CSS. Cámbialas para adaptar los estilos a tus temas claro y oscuro.</p>
          <Code>{`:root {\n  --bg: #ffffff;      /* fondo de página */\n  --surface: #ffffff; /* superficies */\n  --card: #f1f1f2;    /* tarjetas sin borde */\n  --sunken: #f1f1f2;  /* pistas y campos */\n  --ink: #17181a;     /* texto y botones sólidos */\n  --muted: #60636a;   /* texto secundario */\n  --line: #ececee;    /* líneas finas */\n  --accent: #ff5b22;  /* un solo color de acento */\n  --ok: #147a4b;\n  --bad: #d8362f;\n}`}</Code>
          <div className="swatches">{['bg', 'surface', 'card', 'sunken', 'ink', 'muted', 'line', 'accent', 'ok', 'bad'].map((s) => <span key={s}><i style={{ background: `var(--${s})` }} />--{s}</span>)}</div>

          <h2 id="movimiento" className="h3">Sistema de movimiento</h2>
          <p>Hay un solo resorte para toda la interfaz. Los bloques lo leen con <code>useFeel()</code>, así que un cambio se nota en todas partes y nada queda desparejo. Para afinarlo, <code>useFeel().setCustomSpring({'{'} stiffness, damping, mass {'}'})</code> reemplaza el ajuste activo; elegir Calma, Elástico o Seco lo devuelve a un preajuste. Puedes probarlo en vivo en <a href="/lab">Tacto Lab</a>.</p>
          <div className="doc-demo"><FeelPicker id="docs" /><SpringCurve /></div>
          <div className="doc-table" tabIndex={0} aria-label="Ajustes de movimiento"><table className="props">
            <thead><tr><th>Ajuste</th><th>Rigidez</th><th>Amortiguación</th><th>Para qué</th></tr></thead>
            <tbody>
              {(Object.keys(FEELS) as FeelName[]).map((f) => <tr key={f}><td>{FEELS[f].label}</td><td>{FEELS[f].stiffness}</td><td>{FEELS[f].damping}</td><td>{f === 'calma' ? 'Herramientas de trabajo y paneles densos' : f === 'elastico' ? 'Productos de consumo; rebota una vez' : 'Interfaces rápidas, sin rebote'}</td></tr>)}
            </tbody>
          </table></div>
          <p>Cuatro reglas que siguen todos los bloques:</p>
          <ul>
            <li><b>Pulsar es inmediato.</b> La escala baja a 0.96–0.97 sin retardo; el rebote ocurre solo al soltar.</li>
            <li><b>Lo que entra viaja poco.</b> Entre 8 y 18 px. Más distancia se lee como lentitud.</li>
            <li><b>Salir es más rápido que entrar.</b> Las salidas duran alrededor de 180 ms.</li>
            <li><b>Movimiento reducido.</b> Si el sistema lo pide, se quitan desplazamientos y escalas y quedan solo los cambios de opacidad.</li>
          </ul>

          <h2 id="sonidos" className="h3">Sonidos</h2>
          <p>Los sonidos se sintetizan con Web Audio la primera vez que el usuario interactúa. No hay archivos.</p>
          <Code>{`import { play, setMuted, setPitch } from '@/lib/sound'\n\nplay('success')   // tick, pop, on, off, success, error, send, whoosh, lift, drop\nsetMuted(true)    // se guarda en el navegador\nsetPitch(1.2)     // tono global, de 0.5 a 1.8`}</Code>
          <p>En <a href="/sonidos">/sonidos</a> puedes tocar los diez sonidos con las teclas <kbd>1</kbd> a <kbd>0</kbd>, cambiar el tono y ver la señal en un osciloscopio.</p>

          <h2 id="agentes" className="h3">Uso con agentes</h2>
          <p>Cada ficha tiene un botón <b>Copiar para agente</b> que entrega al agente el código, las dependencias y las reglas del bloque. El índice completo está en <a href="/llms.txt">/llms.txt</a> y la ficha completa de cada bloque en <a href="/llms-full.txt">/llms-full.txt</a>.</p>
          <Code>{`Lee ${window.location.origin}/llms.txt y agrega una caja de prompt\ncon aprobación de comandos usando los bloques de Tacto.`}</Code>
          <p>Para máquinas hay además un manifiesto estructurado en <a href="/r/catalog.json">/r/catalog.json</a> con los 116 bloques, sus dependencias y sus reglas de uso, una guía en <a href="https://github.com/sfaaf131/bali/blob/main/AGENTS.md" target="_blank" rel="noopener noreferrer">AGENTS.md</a> y un banco de composición en <a href="/lab">/lab</a> que exporta el contexto de lo que armes.</p>
          <p>Tacto Connect es un servidor MCP de solo lectura con nueve herramientas (<code>search_components</code>, <code>get_component</code>, <code>get_design_system</code>, <code>get_layout_recipe</code>, <code>inspect_design_consistency</code> y <code>export_design_context</code>, <code>compile_design_spec</code>, <code>validate_design_spec</code> y <code>audit_existing_css</code>). Se usa en local con <code>node scripts/mcp-server.mjs</code> (stdio) o en remoto con <code>POST /api/mcp</code>; la configuración para tu cliente se describe en <a href="/docs#agentes">esta sección</a>. Tacto DNA exporta la identidad en W3C DTCG 2025.10, CSS y Tailwind v4, y <code>npm run vision -- --url &lt;url&gt;</code> audita una página con navegador real. El compilador de diseño (<code>TactoSpec v1</code>) y la identidad Tacto DNA están disponibles en <code>src/platform</code> y por el servidor MCP; <code>npm run upgrade-audit -- --dir &lt;carpeta&gt;</code> analiza de forma estática CSS y TSX existentes, y <code>POST /api/engine</code> expone la compilación determinista y la estimación de costes (la generación con modelo de lenguaje requiere <code>TACTO_AI_API_KEY</code> en el servidor). La skill instalable para editores sigue en desarrollo.</p>

          <h2 id="licencia" className="h3">Licencia</h2>
          <p>Tacto se publica bajo licencia MIT. Puedes usarlo en proyectos propios, comerciales y de clientes, copiarlo y modificarlo. Conserva los avisos de copyright cuando redistribuyas el código.</p>
          <p>Los 43 bloques de Bencho conservan su <a href="/licencias.txt">aviso de licencia MIT</a>.</p>
        </div>
      </div>
    </section>
  )
}
