import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Plus } from 'lucide-react'
import { blocks, categories, freeCount, type Category } from '../blocks'
import { soundNames, play } from '../lib/sound'
import BlockCard from '../ui/BlockCard'
import { Command, Eyebrow, FeelPicker, Reveal } from '../ui/bits'
import { AgentTerminal, SoundPads, SpringCurve } from '../ui/widgets'
import { Plans } from './Pricing'

const faqs = [
  ['¿Qué es Tacto?', 'Una colección de bloques React interactivos, sonidos de interfaz sintetizados y un sistema de movimiento. Copias el código a tu proyecto y es tuyo: no hay paquete que actualizar ni proveedor que envolver.'],
  ['¿Cómo lo usa mi agente de código?', 'Cada bloque trae un botón "Copiar prompt" con el código, las dependencias y las reglas de uso. El sitio publica además un llms.txt con el índice completo. El servidor MCP y la skill están en desarrollo.'],
  ['¿Qué necesito instalar?', 'React 19 y la librería motion. Los iconos usan lucide-react. Los sonidos no necesitan archivos: se generan con Web Audio en el navegador.'],
  ['¿Puedo usarlo en proyectos comerciales?', 'Sí. Los bloques gratis son MIT. Los bloques Pro se pueden usar en proyectos propios y de clientes sin límite; lo único que no se permite es revenderlos como otra librería de componentes.'],
  ['¿Respeta las preferencias de movimiento reducido?', 'Sí. Todo pasa por una sola configuración que desactiva los desplazamientos y escalas cuando el sistema pide reducir movimiento.'],
  ['¿Puedo cambiar cómo se mueve todo?', 'Sí. Hay tres ajustes —Calma, Elástico y Seco— que cambian el resorte de todos los bloques a la vez. Pruébalo con el selector de arriba.'],
]

export default function Home() {
  const [cat, setCat] = useState<Category | 'Todos'>('Todos')
  const [faq, setFaq] = useState<number | null>(0)
  const shown = blocks.filter((b) => cat === 'Todos' || b.category === cat)
  const words = ['Interfaces', 'que', 'se']
  return (
    <>
      <section className="hero wrap">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <Link to="/novedades" className="pill-link"><b>Nuevo</b> {blocks.length} bloques y {soundNames.length} sonidos en la versión 0.1 <ArrowRight size={13} /></Link>
        </motion.div>
        <h1 className="display">
          {words.map((w, i) => (
            <motion.span key={w} initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.6, delay: 0.08 + i * 0.07, ease: [0.2, 0.7, 0.2, 1] }}>{w} </motion.span>
          ))}
          <motion.em initial={{ opacity: 0, y: 28, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.36 }}>sienten,</motion.em>
          <br />
          {'listas para tu agente.'.split(' ').map((w, i) => (
            <motion.span key={w} initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.6, delay: 0.46 + i * 0.06, ease: [0.2, 0.7, 0.2, 1] }}>{w} </motion.span>
          ))}
        </h1>
        <motion.p className="lead" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
          Bloques React con movimiento medido y sonido propio. Tu agente de código los encuentra, los instala y sabe cuándo usarlos.
        </motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <Link to="/bloques" className="btn btn-solid btn-lg" onClick={() => play('pop')}>Ver los bloques</Link>
          <Command>npx shadcn@latest add @tacto/prompt-box</Command>
        </motion.div>
        <motion.p className="hero-note" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }}>
          Pensado para Claude Code, Cursor, Codex y cualquier agente que lea Markdown.
        </motion.p>
      </section>

      <section className="wrap" id="bloques">
        <div className="toolbar">
          <div className="chips">
            {(['Todos', ...categories] as const).map((c) => (
              <button key={c} className="chip" data-on={cat === c} onClick={() => { setCat(c); play('tick') }}>
                {cat === c && <motion.span layoutId="chip-on" className="chip-on" />}
                <span>{c}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-feel"><span>Cómo se mueve todo</span><FeelPicker id="home" /></div>
        </div>
        <div className="masonry">
          <AnimatePresence mode="popLayout">
            {shown.map((b) => (
              <motion.div key={b.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
                <BlockCard block={b} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <p className="center-note">{freeCount} bloques son gratis y de código abierto. <Link to="/bloques">Ver el catálogo completo</Link></p>
      </section>

      <section className="wrap section">
        <Reveal><Eyebrow>Qué incluye</Eyebrow><h2 className="h2">Movimiento, sonido y agentes: tres capas que trabajan <em>juntas</em>.</h2></Reveal>
        <div className="bento">
          <Reveal className="bento-cell bento-wide">
            <div className="bento-copy"><h3>Movimiento como sistema</h3><p>Un solo resorte gobierna todos los bloques. Cámbialo y verás la curva real, con su tiempo de asentamiento.</p><FeelPicker id="bento" /></div>
            <SpringCurve />
          </Reveal>
          <Reveal className="bento-cell" delay={0.05}>
            <div className="bento-copy"><h3>Sonidos sin archivos</h3><p>{soundNames.length} sonidos sintetizados con Web Audio. Pesan cero bytes y se silencian con un interruptor.</p></div>
            <SoundPads names={['tick', 'pop', 'on', 'success', 'send', 'error']} />
          </Reveal>
          <Reveal className="bento-cell" delay={0.05}>
            <div className="bento-copy"><h3>Hecho para agentes <span className="tag" data-tier="soon">MCP pronto</span></h3><p>Cada bloque declara cuándo usarlo, cuándo no y qué no debe tocar el agente.</p></div>
            <AgentTerminal />
          </Reveal>
          <Reveal className="bento-cell bento-wide bento-dark" delay={0.1}>
            <div className="bento-copy"><h3>Cada bloque llega con su ficha</h3><p>Especificación de movimiento en milisegundos, notas de accesibilidad, sonidos asociados y reglas para el agente. No solo una vista previa y un botón de copiar.</p><Link to="/b/tool-approval" className="btn btn-invert">Ver una ficha <ArrowRight size={14} /></Link></div>
            <ul className="spec-list">
              <li><b>Movimiento</b><span>press 0.97 · 14 px · resorte global</span></li>
              <li><b>Accesibilidad</b><span>teclado, roles y aria-live</span></li>
              <li><b>Sonido</b><span>encender · éxito · error</span></li>
              <li><b>Agente</b><span>cuándo usar · cuándo no</span></li>
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="wrap section" id="precios">
        <Reveal><Eyebrow>Precios</Eyebrow><h2 className="h2">Paga una vez. El código es <em>tuyo</em>.</h2></Reveal>
        <Plans />
      </section>

      <section className="wrap section faq-wrap">
        <Reveal><Eyebrow>Preguntas</Eyebrow><h2 className="h2">Lo que conviene saber antes.</h2></Reveal>
        <div className="faq">
          {faqs.map(([q, a], i) => (
            <div key={q} className="faq-item" data-open={faq === i}>
              <button aria-expanded={faq === i} onClick={() => { setFaq(faq === i ? null : i); play('tick') }}>
                {q}<motion.span animate={{ rotate: faq === i ? 45 : 0 }}><Plus size={18} /></motion.span>
              </button>
              <AnimatePresence initial={false}>
                {faq === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}><p>{a}</p></motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap">
        <Reveal className="cta">
          <h2 className="h2">Dale buen <em>tacto</em> a lo que construye tu agente.</h2>
          <div className="hero-actions"><Link to="/bloques" className="btn btn-invert btn-lg">Explorar bloques</Link><Link to="/docs" className="btn btn-ghost-invert btn-lg">Leer la documentación</Link></div>
        </Reveal>
      </section>
    </>
  )
}
