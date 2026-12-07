import { Link } from 'react-router-dom'
import { blocks } from '../blocks'
import { Logo } from './Header'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <Logo />
          <p>Bloques de interfaz con tacto, sonido y movimiento, escritos para que los instale tu agente de código.</p>
        </div>
        <div>
          <h4>Bloques gratis</h4>
          {blocks.filter((b) => b.tier === 'gratis').slice(0, 6).map((b) => <Link key={b.slug} to={`/b/${b.slug}`}>{b.name}</Link>)}
        </div>
        <div>
          <h4>Producto</h4>
          <Link to="/bloques">Catálogo</Link><Link to="/sonidos">Sonidos</Link><Link to="/precios">Precios</Link><Link to="/novedades">Novedades</Link>
        </div>
        <div>
          <h4>Recursos</h4>
          <Link to="/docs">Primeros pasos</Link><Link to="/docs#movimiento">Sistema de movimiento</Link><Link to="/docs#agentes">Uso con agentes</Link><a href="/llms.txt">llms.txt</a>
        </div>
      </div>
      <div className="wrap footer-end">
        <span>© 2026 Tacto. Código propio; los bloques gratis se publican bajo licencia MIT.</span>
        <span>Hecho con movimiento medido.</span>
      </div>
    </footer>
  )
}
