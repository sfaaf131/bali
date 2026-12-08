import { Link } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'
import { bySlug } from '../blocks'
import { useLabSlugs } from '../lib/lab'

export default function Lab() {
  const [slugs] = useLabSlugs()
  const pinned = slugs.map((s) => bySlug(s)).filter((b) => !!b)
  return (
    <section className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="tag"><FlaskConical size={14} aria-hidden /> Tacto Lab</span>
        <h1 className="display">Banco de pruebas</h1>
        <p className="lead">Estamos terminando el Lab completo. Mientras tanto, estos son los bloques que has fijado.</p>
      </header>
      <div className="wrap narrow">
        {pinned.length > 0 ? (
          <ul className="lab-stub">
            {pinned.map((b) => <li key={b.slug}><Link to={`/b/${b.slug}`}>{b.name}</Link><span>{b.category}</span></li>)}
          </ul>
        ) : <p className="center-note">Aún no has añadido bloques al Lab. Usa el botón Lab de cualquier bloque.</p>}
        <div className="open-actions"><Link to="/bloques" className="btn btn-solid">Explorar bloques</Link></div>
      </div>
    </section>
  )
}
