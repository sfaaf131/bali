import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Bot, ChevronDown, Code2, MousePointer2, Terminal } from 'lucide-react'
import { blocks, bySlug, featured, type Block } from '../blocks'
import { soundNames, play } from '../lib/sound'
import { site } from '../lib/site'
import BlockCard from '../ui/BlockCard'
import { Command, FeelPicker, Reveal, SkinPicker } from '../ui/bits'
import { SKINS } from '../lib/feel'
import { AgentTerminal, SoundPads, SpringCurve } from '../ui/widgets'
import Studio from '../ui/Studio'
import Versus from '../ui/Versus'

const faqs = [
  ['¿Qué es Tacto?', 'Una colección open source de bloques React interactivos, sonidos de interfaz sintetizados y un sistema de movimiento. Copias el código a tu proyecto y es tuyo: no hay paquete que actualizar ni proveedor que envolver.'],
  ['¿Cómo lo usa mi agente de código?', 'Cada bloque trae un botón "Copiar prompt" con el código, las dependencias y las reglas de uso. El sitio publica además un llms.txt con el índice completo. También hay un registro compatible con shadcn. El servidor MCP y la skill están en desarrollo.'],
  ['¿Qué necesito instalar?', 'React 19 y la librería motion. Los iconos usan lucide-react. Los sonidos no necesitan archivos: se generan con Web Audio en el navegador.'],
  ['¿Puedo usarlo en proyectos comerciales?', 'Sí. Tacto se publica bajo licencia MIT: puedes usarlo en proyectos propios, comerciales y de clientes. Los bloques importados de Bencho conservan su atribución MIT.'],
  ['¿Respeta las preferencias de movimiento reducido?', 'Sí. Todo pasa por una sola configuración que desactiva los desplazamientos y escalas cuando el sistema pide reducir movimiento.'],
  ['¿Puedo cambiar cómo se mueve todo?', 'Sí. Hay tres ajustes —Calma, Elástico y Seco— que cambian el resorte de todos los bloques a la vez, y cinco pieles que cambian color, radios y tipografía.'],
]

const KpiCard = lazy(() => import('../blocks/KpiCard'))
const Rating = lazy(() => import('../blocks/Rating'))
const agents = [[Terminal, 'Claude Code'], [MousePointer2, 'Cursor'], [Code2, 'Codex'], [Bot, 'Devin']] as const

export default function Home() {
  const [faq, setFaq] = useState<number | null>(null)
  const shown = featured.map((s) => bySlug(s)).filter((b): b is Block => !!b)
  return (
    <>
      <section className="hero">
        <i className="hero-dots" data-side="l" aria-hidden /><i className="hero-dots" data-side="r" aria-hidden />
        <motion.h1 className="display" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>Bloques de interfaz vivos <br />para agentes de código</motion.h1>
        <motion.p className="lead" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.08 }}>
          Una librería <b>open source</b> de <b>componentes React interactivos</b> y <b>microinteracciones</b> que tu agente puede instalar, listos para cualquier proyecto.
        </motion.p>
        <motion.ul className="hero-agents" aria-label="Funciona con" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.18 }}>
          {agents.map(([Icon, name]) => <li key={name} title={name}><Icon size={15} /><span>{name}</span></li>)}
        </motion.ul>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}>
          <div className="hero-actions"><Link to="/bloques" className="btn btn-solid" onClick={() => play('pop')}>Explorar los bloques</Link><a href={site.repo} target="_blank" rel="noopener noreferrer" className="btn">GitHub</a></div>
          <div className="hero-command"><Command>{`npx shadcn@latest add ${window.location.origin}/r/prompt-box.json`}</Command></div>
        </motion.div>
        <p className="hero-note">{blocks.length} bloques MIT · {soundNames.length} sonidos · {Object.keys(SKINS).length} pieles · 3 resortes globales</p>
      </section>

      <section className="bleed">
        <div className="masonry">
          {shown.map((b, i) => <div key={b.slug}><BlockCard block={b} index={i} /></div>)}
        </div>
        <div className="more"><Link to="/bloques" className="btn" onClick={() => play('tick')}>Todos los bloques</Link></div>
      </section>

      <section className="bleed">
        <div className="banner dark-scope">
          <Reveal>
            <h2>Tacto <span>en vivo</span></h2>
            <p>Una sesión de agente completa, armada solo con bloques de la librería. Pasa el cursor y toma el control.</p>
          </Reveal>
          <Reveal className="banner-studio"><Studio /></Reveal>
        </div>
      </section>

      <section className="bleed bento">
        <Reveal className="cell">
          <header><h3>Movimiento como sistema</h3><p>Un solo resorte gobierna todos los bloques. Cámbialo y mira la curva real.</p></header>
          <div className="cell-body"><SpringCurve /><FeelPicker id="bento" /></div>
        </Reveal>
        <Reveal className="cell" delay={0.05}>
          <header><h3>Sonidos de Tacto <Link to="/sonidos" aria-label="Ver todos los sonidos"><ArrowRight size={14} /></Link></h3><p>{soundNames.length} sonidos sintetizados, sin archivos. Pulsa uno para oírlo.</p></header>
          <div className="cell-body"><SoundPads names={['tick', 'pop', 'on', 'success', 'send', 'error']} /></div>
        </Reveal>
        <Reveal className="cell">
          <header><h3>Hecho para agentes</h3><p>Cada bloque declara cuándo usarlo, cuándo no y qué no debe tocar el agente.</p></header>
          <div className="cell-body"><AgentTerminal /></div>
        </Reveal>
        <Reveal className="cell" delay={0.05}>
          <header><h3>Cinco pieles</h3><p>Color, radios y tipografía cambian con unas pocas variables. Elige una y mira toda la página.</p></header>
          <div className="cell-body cell-skins"><SkinPicker labels id="home" /><Suspense fallback={null}><div><KpiCard /><Rating /></div></Suspense></div>
        </Reveal>
        <Reveal className="cell cell-wide">
          <header><h3>Vivo al tacto</h3><p>Los mismos cuatro controles, sin y con Tacto. Pruébalos.</p></header>
          <Versus />
        </Reveal>
      </section>

      <section className="faq">
        <h2>Preguntas</h2>
        {faqs.map(([q, a], i) => (
          <div key={q} className="faq-item" data-open={faq === i}>
            <button type="button" aria-expanded={faq === i} onClick={() => { setFaq(faq === i ? null : i); play('tick') }}>
              {q}<motion.span animate={{ rotate: faq === i ? 180 : 0 }}><ChevronDown size={16} /></motion.span>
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
