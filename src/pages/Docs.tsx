import { FEELS, type FeelName } from '../lib/feel'
import Code from '../ui/Code'
import { Command, Eyebrow, FeelPicker } from '../ui/bits'
import { SpringCurve } from '../ui/widgets'

const toc = [['inicio', 'Primeros pasos'], ['tema', 'Tema y colores'], ['movimiento', 'Sistema de movimiento'], ['sonidos', 'Sonidos'], ['agentes', 'Uso con agentes'], ['licencia', 'Licencia']]

export default function Docs() {
  return (
    <section className="wrap page docs">
      <aside className="toc">
        <span>En esta página</span>
        {toc.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </aside>
      <div className="prose">
        <Eyebrow>Documentación</Eyebrow>
        <h1 className="h1">Todo en <em>una</em> página</h1>

        <h2 id="inicio" className="h3">Primeros pasos</h2>
        <p>Tacto no es un paquete. Cada bloque es un archivo que copias a tu proyecto y editas como cualquier otro. Solo necesitas React 19 y dos dependencias:</p>
        <Command>npm install motion lucide-react</Command>
        <p>Copia <code>lib/feel.tsx</code> y <code>lib/sound.ts</code>, y envuelve tu aplicación una vez:</p>
        <Code>{`import { FeelProvider } from '@/lib/feel'\n\n<FeelProvider>\n  <App />\n</FeelProvider>`}</Code>

        <h2 id="tema" className="h3">Tema y colores</h2>
        <p>Los bloques leen nueve variables CSS. Cámbialas una vez y todo el sistema se adapta, en claro y en oscuro.</p>
        <Code>{`:root {\n  --bg: #f6f4ef;      /* fondo de página */\n  --surface: #ffffff; /* tarjetas */\n  --sunken: #ece9e1;  /* pistas y campos */\n  --ink: #17160f;     /* texto y botones sólidos */\n  --muted: #6e6b60;   /* texto secundario */\n  --line: #dedacf;    /* bordes */\n  --accent: #ff5b22;  /* un solo color de acento */\n  --ok: #1e9e62;\n  --bad: #d8362f;\n}`}</Code>
        <div className="swatches">{['bg', 'surface', 'sunken', 'ink', 'muted', 'line', 'accent', 'ok', 'bad'].map((s) => <span key={s}><i style={{ background: `var(--${s})` }} />--{s}</span>)}</div>

        <h2 id="movimiento" className="h3">Sistema de movimiento</h2>
        <p>Hay un solo resorte para toda la interfaz. Los bloques lo leen con <code>useFeel()</code>, así que un cambio se nota en todas partes y nada queda desparejo.</p>
        <div className="doc-demo"><FeelPicker id="docs" /><SpringCurve /></div>
        <table className="props">
          <thead><tr><th>Ajuste</th><th>Rigidez</th><th>Amortiguación</th><th>Para qué</th></tr></thead>
          <tbody>
            {(Object.keys(FEELS) as FeelName[]).map((f) => <tr key={f}><td>{FEELS[f].label}</td><td>{FEELS[f].stiffness}</td><td>{FEELS[f].damping}</td><td>{f === 'calma' ? 'Herramientas de trabajo y paneles densos' : f === 'elastico' ? 'Productos de consumo; rebota una vez' : 'Interfaces rápidas, sin rebote'}</td></tr>)}
          </tbody>
        </table>
        <p>Cuatro reglas que siguen todos los bloques:</p>
        <ul>
          <li><b>Pulsar es inmediato.</b> La escala baja a 0.96–0.97 sin retardo; el rebote ocurre solo al soltar.</li>
          <li><b>Lo que entra viaja poco.</b> Entre 8 y 18 px. Más distancia se lee como lentitud.</li>
          <li><b>Salir es más rápido que entrar.</b> Las salidas duran alrededor de 180 ms.</li>
          <li><b>Movimiento reducido.</b> Si el sistema lo pide, se quitan desplazamientos y escalas y quedan solo los cambios de opacidad.</li>
        </ul>

        <h2 id="sonidos" className="h3">Sonidos</h2>
        <p>Los sonidos se sintetizan con Web Audio la primera vez que el usuario interactúa. No hay archivos.</p>
        <Code>{`import { play, setMuted } from '@/lib/sound'\n\nplay('success')   // tic, pop, on, off, success, error, send, whoosh, lift, drop\nsetMuted(true)    // se guarda en el navegador`}</Code>

        <h2 id="agentes" className="h3">Uso con agentes</h2>
        <p>Cada ficha tiene un botón <b>Copiar prompt</b> que entrega al agente el código, las dependencias y las reglas del bloque. El índice completo está en <a href="/llms.txt">/llms.txt</a>.</p>
        <Code>{`Lee https://tacto.dev/llms.txt y agrega una caja de prompt\ncon aprobación de comandos usando los bloques de Tacto.`}</Code>
        <p>El servidor MCP y la skill instalable están en desarrollo; cuando salgan, el agente podrá buscar bloques por descripción sin salir del editor.</p>

        <h2 id="licencia" className="h3">Licencia</h2>
        <p>Los bloques gratis son MIT. Los bloques Pro pueden usarse en cualquier cantidad de proyectos propios o de clientes. No se permite redistribuirlos como plantilla, kit o librería de componentes.</p>
      </div>
    </section>
  )
}
