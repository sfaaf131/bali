import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { blocks, bySlug, type Block } from '../blocks'
import { play } from '../lib/sound'
import { site } from '../lib/site'
import BlockCard from '../ui/BlockCard'
import HeroInstrument from '../ui/HeroInstrument'
import { Command } from '../ui/bits'

const own = blocks.filter((b) => !b.origin).length
const vendored = blocks.length - own

const faqs = [
  ['¿Qué es Tacto?', `Una colección open source de ${blocks.length} bloques React interactivos (${own} propios y ${vendored} de Bencho bajo licencia MIT), sonidos sintetizados y un motor de resortes. Copias el código a tu proyecto y es tuyo: no hay paquete que actualizar ni proveedor que envolver.`],
  ['¿Cómo lo usa mi agente de código?', 'Hoy hay un servidor MCP de solo lectura (scripts/mcp-server.mjs por stdio y /api/mcp por HTTP), la identidad de diseño Tacto DNA en W3C DTCG 2025.10 (/dna y /r/dna.json), el manifiesto /r/catalog.json, llms.txt y la guía AGENTS.md. Cada bloque trae además un botón "Copiar para agente" con el código, las dependencias y las reglas de uso. Solo la skill instalable para editores sigue en desarrollo.'],
  ['¿Qué es Tacto Lab?', 'Un banco de pruebas donde combinas bloques reales, ajustas el resorte y el tema en vivo, y exportas JSX, tokens CSS o contexto para tu agente.'],
  ['¿Qué necesito instalar?', 'React 19 y la librería motion. Los iconos usan lucide-react. Los sonidos no necesitan archivos: se generan con Web Audio en el navegador.'],
  ['¿Puedo usarlo en proyectos comerciales?', 'Sí. Tacto se publica bajo licencia MIT: puedes usarlo en proyectos propios, comerciales y de clientes. Los bloques importados de Bencho conservan su atribución MIT.'],
  ['¿Respeta las preferencias de movimiento reducido?', 'Sí. Todo pasa por una sola configuración que desactiva los desplazamientos y escalas cuando el sistema pide reducir movimiento.'],
  ['¿Puedo cambiar cómo se mueve todo?', 'Sí. Hay tres ajustes (Calma, Elástico y Seco) y dos controles para afinar la rigidez y la amortiguación del resorte global en vivo. Cinco pieles cambian además el color y la tipografía.'],
]

const specimens = ['split-diff-scrubber', 'prompt-box', 'tool-approval', 'hold-button', 'elastic-slider', 'magnetic-button', 'voice-orb', 'bar-chart', 'sort-list']
const agents = ['Claude Code', 'Cursor', 'Codex', 'Devin']

export default function Home() {
  const [faq, setFaq] = useState<number | null>(null)
  const shown = specimens.map((s) => bySlug(s)).filter((b): b is Block => !!b)
  return (
    <>
      <section className="hero-split wrap-wide">
        <div className="hero-copy">
          <span className="hero-badge"><span className="eyebrow-dot" aria-hidden="true" /> OPEN SOURCE · MIT · {blocks.length} BLOQUES · 0 KB AUDIO</span>
          <motion.h1 className="hero-title" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>Interfaces que se sienten al tacto.</motion.h1>
          <p className="hero-sub">La capa de inteligencia de diseño open source para software hecho con IA: componentes con física real, una identidad de diseño portable y un compilador que va de la intención al código.</p>
          <div className="hero-actions">
            <Link to="/bloques" className="btn btn-solid" onClick={() => play('pop')}>Explorar {blocks.length} bloques</Link>
            <Link to="/create" className="btn">Abrir Create</Link>
            <a href={site.repo} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">GitHub</a>
          </div>
          <div className="hero-command"><Command>{`npx shadcn@latest add ${window.location.origin}/r/tactile-dial.json`}</Command></div>
          <p className="hero-endpoints">
            <span>{agents.join(' · ')}</span>
            <span><a href="/llms.txt">/llms.txt</a> · <a href="/r/catalog.json">/r/catalog.json</a> · <Link to="/open-source">Open source (MIT)</Link></span>
          </p>
        </div>
        <HeroInstrument />
      </section>

      <section className="wrap-wide section" aria-labelledby="originales">
        <header className="section-head">
          <div>
            <span className="section-index">01 / ORIGINALES DE TACTO</span>
            <h2 id="originales">Diseñados desde cero para responder al gesto</h2>
          </div>
          <nav className="section-jump" aria-label="Filtrar por origen">
            <Link to="/bloques?origen=tacto">Ver los {own} propios</Link>
            <Link to="/bloques?origen=bencho">Bencho MIT ({vendored})</Link>
          </nav>
        </header>
        <div className="specimen-grid">
          {shown.map((b, i) => <BlockCard key={b.slug} block={b} index={i} compact />)}
        </div>
        <div className="section-cta">
          <Link to="/bloques" className="btn btn-solid" onClick={() => play('tick')}>Explorar los {blocks.length} bloques</Link>
          <Link to="/lab" className="btn">Abrir Tacto Lab</Link>
        </div>
      </section>

      <section className="wrap-wide section" aria-labelledby="plataforma">
        <header className="section-head">
          <div>
            <span className="section-index">02 / PLATAFORMA DE DISEÑO</span>
            <h2 id="plataforma">De la intención al código, con la misma identidad</h2>
          </div>
        </header>
        <div className="platform-grid">
          <article className="spec-panel">
            <h3>Tacto Create</h3>
            <p>Compilador de diseño: describes una aplicación y obtiene tres direcciones, una <code>TactoSpec</code> editable con deshacer y rehacer, y cinco archivos reales. Todo en tu navegador, a $0.</p>
            <p className="spec-flow">Intención → TactoSpec → Código</p>
            <Link to="/create" className="btn btn-solid btn-sm">Abrir Tacto Create</Link>
          </article>
          <article className="spec-panel">
            <h3>Tacto Lab</h3>
            <p>Combina bloques reales, ajusta la física de resortes y el tema en vivo, y exporta JSX, tokens CSS o contexto completo para tu agente.</p>
            <Link to="/lab" className="btn btn-solid btn-sm">Abrir Tacto Lab</Link>
          </article>
          <article className="spec-panel">
            <h3>Tacto DNA y MCP</h3>
            <p>Identidad de diseño en W3C DTCG 2025.10 y un servidor MCP de solo lectura con nueve herramientas (<code>/api/mcp</code> y stdio). <code>npm run vision</code> y <code>npm run upgrade-audit</code> auditan tu código.</p>
            <ul className="spec-links">
              <li><Link to="/dna">/dna</Link></li>
              <li><a href="/r/dna.json">/r/dna.json</a></li>
              <li><a href="/r/catalog.json">/r/catalog.json</a></li>
              <li><a href="/llms.txt">/llms.txt</a></li>
              <li><Link to="/docs#agentes">/docs#agentes</Link></li>
            </ul>
          </article>
        </div>
      </section>

      <section className="faq" aria-labelledby="preguntas">
        <span className="section-index">03 / PREGUNTAS</span>
        <h2 id="preguntas">Preguntas frecuentes</h2>
        {faqs.map(([q, a], i) => (
          <div key={q} className="faq-item" data-open={faq === i}>
            <button type="button" aria-expanded={faq === i} onClick={() => { setFaq(faq === i ? null : i); play('tick') }}>
              {q}<motion.span animate={{ rotate: faq === i ? 180 : 0 }}><ChevronDown size={16} aria-hidden /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {faq === i && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}><p>{a}</p></motion.div>}
            </AnimatePresence>
          </div>
        ))}
        <p className="faq-more">¿Otra duda? Revisa la <Link to="/docs">documentación</Link>.</p>
      </section>
    </>
  )
}
