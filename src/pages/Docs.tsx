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
          <Code>{`:root {\n  --bg: #ffffff;      /* fondo de página */\n  --surface: #ffffff; /* tarjetas */\n  --sunken: #f1f1f2;  /* pistas y campos */\n  --ink: #17181a;     /* texto y botones sólidos */\n  --muted: #60636a;   /* texto secundario */\n  --line: #ececee;    /* bordes */\n  --accent: #ff5b22;  /* un solo color de acento */\n  --ok: #147a4b;\n  --bad: #d8362f;\n}`}</Code>
          <div className="swatches">{['bg', 'surface', 'sunken', 'ink', 'muted', 'line', 'accent', 'ok', 'bad'].map((s) => <span key={s}><i style={{ background: `var(--${s})` }} />--{s}</span>)}</div>

          <h2 id="movimiento" className="h3">Sistema de movimiento</h2>
          <p>Hay un solo resorte para toda la interfaz. Los bloques lo leen con <code>useFeel()</code>, así que un cambio se nota en todas partes y nada queda desparejo.</p>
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
          <Code>{`import { play, setMuted } from '@/lib/sound'\n\nplay('success')   // tick, pop, on, off, success, error, send, whoosh, lift, drop\nsetMuted(true)    // se guarda en el navegador`}</Code>

          <h2 id="agentes" className="h3">Uso con agentes</h2>
          <p>Cada ficha tiene un botón <b>Copiar para agente</b> que entrega al agente el código, las dependencias y las reglas del bloque. El índice completo está en <a href="/llms.txt">/llms.txt</a> y la ficha completa de cada bloque en <a href="/llms-full.txt">/llms-full.txt</a>.</p>
          <Code>{`Lee ${window.location.origin}/llms.txt y agrega una caja de prompt\ncon aprobación de comandos usando los bloques de Tacto.`}</Code>
          <p>El servidor MCP y la skill instalable están en desarrollo; cuando salgan, el agente podrá buscar bloques por descripción sin salir del editor.</p>

          <h2 id="licencia" className="h3">Licencia</h2>
          <p>Tacto se publica bajo licencia MIT. Puedes usarlo en proyectos propios, comerciales y de clientes, copiarlo y modificarlo. Conserva los avisos de copyright cuando redistribuyas el código.</p>
          <p>Los 43 bloques de Bencho conservan su <a href="/licencias.txt">aviso de licencia MIT</a>.</p>
        </div>
      </div>
    </section>
  )
}
