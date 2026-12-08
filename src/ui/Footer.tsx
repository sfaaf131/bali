import { Link } from 'react-router-dom'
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

const flagship = [['tactile-dial', 'Dial con muescas'], ['morph-pill', 'Píldora de estado'], ['radial-menu', 'Menú radial'], ['inertia-deck', 'Mazo con inercia'], ['split-diff-scrubber', 'Revisión de diff'], ['prompt-box', 'Caja de prompt']]

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <Link to="/" className="wordmark">tacto<span>.ui</span></Link>
          <p>Bloques React interactivos y microinteracciones, vivos y listos para ajustar.</p>
        </div>
        <div>
          <h2>Bloques</h2>
          {flagship.map(([slug, name]) => <Link key={slug} to={`/b/${slug}`}>{name}</Link>)}
        </div>
        <div>
          <h2>Producto</h2>
          <Link to="/bloques">Bloques</Link><Link to="/lab">Lab</Link><Link to="/sonidos">Sonidos</Link><Link to="/open-source">Open source</Link><Link to="/novedades">Novedades</Link>
        </div>
        <div>
          <h2>Recursos</h2>
          <Link to="/docs">Primeros pasos</Link><Link to="/docs#movimiento">Movimiento</Link><Link to="/docs#agentes">Uso con agentes</Link><a href="/llms.txt">llms.txt</a><a href="/r/catalog.json">catalog.json</a><a href={site.repo} target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
      <Pulse />
      <div className="footer-end"><span>© 2026 Tacto</span><span>Código abierto bajo licencia MIT.</span></div>
    </footer>
  )
}
