import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Bug, FlaskConical, GitBranch, Scale, ShieldCheck, Terminal } from 'lucide-react'
import { blocks } from '../blocks'
import { useFeel } from '../lib/feel'
import { useLabSlugs } from '../lib/lab'
import { site } from '../lib/site'
import { Command } from '../ui/bits'

const own = blocks.filter((b) => !b.origin).length
const storageKeys = ['tacto-theme', 'tacto-skin', 'tacto-feel', 'tacto-muted', 'tacto-lab-blocks']

function clearTactoStorage() {
  try {
    for (const key of Object.keys(window.localStorage)) if (key.startsWith('tacto-')) window.localStorage.removeItem(key)
  } catch { /* almacenamiento no disponible */ }
}

const pillars = [
  [Scale, 'Licencia MIT', 'Puedes usar, copiar, modificar y redistribuir el código en proyectos propios, comerciales y de clientes. Los 43 bloques de Bencho conservan su atribución MIT.'],
  [FlaskConical, 'Tacto Lab', `Compón los ${blocks.length} bloques (${own} propios y ${blocks.length - own} de Bencho, MIT) en /lab, ajusta la física y el tema en vivo y exporta el resultado.`],
  [ShieldCheck, 'Sin cuenta ni telemetría', 'El catálogo no tiene login, paywall, analítica propia ni seguimiento de usuarios. La preferencia de tema y sonido se guarda solo en tu navegador.'],
  [Terminal, 'Hecho para agentes', 'Cada bloque publica prompt, código, registro shadcn y metadatos de uso. El índice está en llms.txt, el manifiesto en /r/catalog.json, la identidad de diseño en /r/dna.json y hay un servidor MCP de solo lectura en /api/mcp.'],
  [Bug, 'Seguridad responsable', 'No abras un issue público para una vulnerabilidad. Usa los avisos de seguridad privados de GitHub cuando el repositorio sea público.'],
] as const

export default function OpenSource() {
  const { feel, setFeel, skin, setSkin, theme, toggleTheme, customSpring, setCustomSpring } = useFeel()
  const [, lab] = useLabSlugs()
  const [cleared, setCleared] = useState('')
  const clearData = () => {
    if (feel !== 'elastico') setFeel('elastico')
    if (skin !== 'tacto') setSkin('tacto')
    if (theme !== 'claro') toggleTheme()
    if (customSpring) setCustomSpring(null)
    lab.reset()
    clearTactoStorage()
    setTimeout(clearTactoStorage, 120)
    setCleared('Datos locales borrados')
  }
  return (
    <section className="resource-page">
      <header className="hero hero-sm resource-hero">
        <span className="tag"><Scale size={14} /> Open source</span>
        <h1 className="display">Gratis, abierto y tuyo.</h1>
        <p className="lead">Tacto se publica como una librería de código abierto: <b>{blocks.length} bloques React</b>, y un sistema de movimiento bajo licencia MIT.</p>
        <div className="open-actions">
          <a className="btn btn-solid" href={site.repo} target="_blank" rel="noopener noreferrer"><GitBranch size={15} /> Ver en GitHub</a>
          <Link className="btn" to="/bloques">Explorar bloques</Link>
          <Link className="btn btn-quiet" to="/docs"><BookOpen size={15} /> Documentación</Link>
        </div>
      </header>
      <div className="wrap narrow open-page">
        <div className="open-grid">
          {pillars.map(([Icon, title, text]) => (
            <article key={title} className="open-card"><Icon size={18} /><h2>{title}</h2><p>{text}</p></article>
          ))}
        </div>
        <div className="sheet open-sheet">
          <div className="sheet-col">
            <h2 className="h3">Instalar un bloque</h2>
            <Command>{`npx shadcn@latest add ${window.location.origin}/r/prompt-box.json`}</Command>
            <p className="muted">El código queda en tu repositorio. No dependes de Tacto como servicio ni de una suscripción para mantenerlo funcionando.</p>
          </div>
          <div className="sheet-col">
            <h2 className="h3">Contribuir</h2>
            <p className="muted">El código vive en <a href={site.repo} target="_blank" rel="noopener noreferrer">{site.repoName}</a>. Antes de proponer un bloque nuevo, revisa las reglas de movimiento, accesibilidad y uso para agentes en la documentación.</p>
            <p className="muted">El servidor MCP de solo lectura, Tacto DNA y Tacto Vision ya están incluidos; solo la skill instalable para editores sigue en desarrollo y no hace falta para usar el registro.</p>
          </div>
        </div>
        <div className="sheet open-sheet">
          <div className="sheet-col">
            <h2 className="h3" id="hoy-futuro">Open source hoy</h2>
            <ul className="muted">
              <li>Los 116 bloques con licencia MIT, para siempre y sin coste.</li>
              <li>Tacto Lab, el compilador de diseño, Tacto DNA, Tacto Vision y Tacto Upgrade, que funcionan en tu equipo o en tu navegador.</li>
              <li>El servidor MCP de solo lectura y el registro compatible con shadcn.</li>
            </ul>
          </div>
          <div className="sheet-col">
            <h2 className="h3">Futuro Tacto Cloud (opcional)</h2>
            <ul className="muted">
              <li>Inferencia gestionada y sincronización de proyectos para quien no quiera operar su propia infraestructura.</li>
              <li>Nada de esto depende de una cuenta: lo anterior seguirá funcionando sin ella.</li>
              <li>Los pagos no están activos y no hay ningún botón de compra: Stripe está diferido hasta una aprobación expresa.</li>
            </ul>
          </div>
        </div>
        <div className="sheet open-sheet">
          <div className="sheet-col">
            <h2 className="h3">Datos guardados en tu navegador</h2>
            <p className="muted">0 cookies · 0 analítica · 0 peticiones a terceros. Solo se guardan estas preferencias en <code>localStorage</code>, en tu equipo:</p>
            <ul className="muted">{storageKeys.map((k) => <li key={k}><code>{k}</code></li>)}</ul>
          </div>
          <div className="sheet-col">
            <h2 className="h3">Control de tus datos</h2>
            <p className="muted">Borra las cinco claves y vuelve al tema, la piel, el resorte y el Lab por defecto.</p>
            <button type="button" className="btn btn-sm" onClick={clearData}>Borrar datos locales</button>
            <p className="muted" role="status">{cleared}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
