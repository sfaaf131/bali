import { Link } from 'react-router-dom'
import { blocks } from '../blocks'
import { site } from '../lib/site'

// Trama de puntos con forma de onda: el radio de cada punto sigue una señal, como un sonido dibujado.
const pulseDots = (() => {
  const cols = 150, rows = 16
  const dots: [number, number, number][] = []
  for (let x = 0; x < cols; x++) {
    const t = x / cols
    const env = Math.sin(t * Math.PI) ** 0.6
    const h = env * (0.34 + 0.3 * Math.abs(Math.sin(t * 21)) + 0.36 * Math.abs(Math.sin(t * 7.3 + 1)))
    for (let y = 0; y < rows; y++) {
      const d = (rows - y) / rows
      if (d > h + 0.04) continue
      dots.push([x, y, 0.42 * (1 - d / (h + 0.05)) ** 0.5 * (0.35 + (0.65 * y) / rows)])
    }
  }
  return { cols, rows, dots }
})()

function Pulse() {
  const { cols, rows, dots } = pulseDots
  return (
    <svg className="pulse" viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" aria-hidden>
      {dots.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={r} />)}
    </svg>
  )
}

const flagship = [['dial', 'tactile-dial', 'Dial con muescas'], ['pill', 'morph-pill', 'Píldora de estado'], ['radial', 'radial-menu', 'Menú radial'], ['deck', 'inertia-deck', 'Mazo con inercia'], ['diff', 'split-diff-scrubber', 'Revisión de diff'], ['prompt', 'prompt-box', 'Caja de prompt']] as const

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <Link to="/" className="wordmark">tacto<span>2.0</span></Link>
          <p>Laboratorio de componentes React con física de resortes real, sonidos sintetizados y entrega lista para agentes.</p>
        </div>
        <div>
          <h2>Insignia</h2>
          {flagship.map(([key, slug, name]) => <Link key={key} to={`/b/${slug}`}>{name}</Link>)}
        </div>
        <div>
          <h2>Producto</h2>
          <Link to="/bloques">Bloques</Link><Link to="/create">Tacto Create</Link><Link to="/lab">Tacto Lab</Link><Link to="/dna">Tacto DNA</Link><Link to="/sonidos">Sonidos</Link><Link to="/open-source">Open source</Link><Link to="/novedades">Novedades</Link>
        </div>
        <div>
          <h2>Recursos</h2>
          <Link to="/docs">Documentación</Link><a href="/llms.txt">llms.txt</a><a href="/r/catalog.json">catalog.json</a><a href="/r/dna.json">dna.json</a><Link to="/dna#mcp">MCP (/api/mcp)</Link><a href={`${site.repo}/blob/main/docs/ARCHITECTURE.md`} target="_blank" rel="noopener noreferrer">Arquitectura</a><a href={site.repo} target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
      <Pulse />
      <div className="footer-end"><span>© 2026 Tacto · {blocks.length} bloques</span><span>Código abierto bajo licencia MIT.</span></div>
    </footer>
  )
}
