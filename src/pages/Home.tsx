import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { blocks, bySlug, type Block } from '../blocks'
import { play } from '../lib/sound'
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

export default function Home() {
  const [faq, setFaq] = useState<number | null>(null)
  const shown = specimens.map((s) => bySlug(s)).filter((b): b is Block => !!b)
  return (
    <>
      <section className="hero-split wrap-wide">
        <div className="hero-copy">
          <span className="hero-badge">Open source · MIT</span>
          <motion.h1 className="hero-title" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>Interfaces que se sienten al tacto.</motion.h1>
          <p className="hero-sub">La capa de inteligencia de diseño open source para software hecho con IA. Componentes con física real, una identidad portable y un compilador de la intención al código.</p>
          <div className="hero-actions">
            <Link to="/bloques" className="btn btn-solid" onClick={() => play('pop')}>Explorar bloques</Link>
            <Link to="/create" className="btn btn-soft">Abrir Create</Link>
          </div>
          <div className="hero-command"><Command>{`npx shadcn@latest add ${window.location.origin}/r/tactile-dial.json`}</Command></div>
          <p className="hero-endpoints">
            <a href="/llms.txt">/llms.txt</a><a href="/r/catalog.json">/r/catalog.json</a><a href="/api/mcp">/api/mcp</a>
          </p>
        </div>
        <HeroInstrument />
      </section>

      <section className="wrap-wide section" aria-labelledby="originales">
        <header className="section-head">
          <h2 id="originales">Hechos para responder al tacto</h2>
          <nav className="section-jump" aria-label="Filtrar por origen">
            <Link to="/bloques?origen=tacto">{own} originales</Link>
            <Link to="/bloques?origen=bencho">{vendored} Bencho MIT</Link>
            <Link to="/bloques">Ver todos →</Link>
          </nav>
        </header>
        <div className="specimen-grid">
          {shown.map((b, i) => <BlockCard key={b.slug} block={b} index={i} compact />)}
        </div>
      </section>

      <section className="wrap-wide section" aria-labelledby="plataforma">
        <header className="section-head">
          <h2 id="plataforma">De la intención al código, con una sola identidad</h2>
        </header>
        <div className="platform-grid">
          <article className="spec-panel">
            <h3>Tacto Create</h3>
            <p>Describe una aplicación y obtén tres direcciones, una <code>TactoSpec</code> editable con deshacer y rehacer, y cinco archivos reales. Todo en tu navegador, a $0.</p>
            <p className="spec-flow">Intención → TactoSpec → Código</p>
            <Link to="/create" className="spec-link">Abrir Create →</Link>
          </article>
          <article className="spec-panel">
            <h3>Tacto Lab</h3>
            <p>Combina bloques reales, ajusta la física de resortes y el tema en vivo, y exporta JSX, tokens CSS o contexto completo para tu agente.</p>
            <Link to="/lab" className="spec-link">Abrir Lab →</Link>
          </article>
          <article className="spec-panel">
            <h3>Tacto DNA y MCP</h3>
            <p>Identidad de diseño en W3C DTCG 2025.10 y un servidor MCP de solo lectura con nueve herramientas (<code>/api/mcp</code> y stdio). <code>npm run vision</code> y <code>npm run upgrade-audit</code> auditan tu código.</p>
            <Link to="/dna" className="spec-link">Abrir DNA →</Link>
          </article>
        </div>
      </section>

      <section className="faq" aria-labelledby="preguntas">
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
