import { Link } from 'react-router-dom'
import { blocks } from '../blocks'

// Trama de puntos con forma de onda: el radio de cada punto sigue una señal, como un sonido dibujado.
function Pulse() {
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
  return (
    <svg className="pulse" viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" aria-hidden>
      {dots.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={r} />)}
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <Link to="/" className="wordmark">tacto<span>.ui</span></Link>
          <p>Bloques React interactivos y microinteracciones, vivos y listos para ajustar.</p>
        </div>
        <div>
          <h4>Bloques gratis</h4>
          {blocks.filter((b) => b.tier === 'gratis').slice(0, 6).map((b) => <Link key={b.slug} to={`/b/${b.slug}`}>{b.name}</Link>)}
        </div>
        <div>
          <h4>Producto</h4>
          <Link to="/bloques">Bloques</Link><Link to="/sonidos">Sonidos</Link><Link to="/precios">Precios</Link><Link to="/novedades">Novedades</Link>
        </div>
        <div>
          <h4>Recursos</h4>
          <Link to="/docs">Primeros pasos</Link><Link to="/docs#movimiento">Movimiento</Link><Link to="/docs#agentes">Uso con agentes</Link><a href="/llms.txt">llms.txt</a>
        </div>
      </div>
      <Pulse />
      <div className="footer-end"><span>© 2026 Tacto</span><span>Código propio. Bloques gratis bajo licencia MIT.</span></div>
    </footer>
  )
}
