import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Bot, ChevronDown, Code2, MousePointer2, Terminal } from 'lucide-react'
import { blocks, bySlug, featured, type Block } from '../blocks'
import { soundNames, play } from '../lib/sound'
import { site } from '../lib/site'
import BlockCard from '../ui/BlockCard'
import { Command } from '../ui/bits'
import { SKINS } from '../lib/feel'

const faqs = [
  ['¿Qué es Tacto?', `Una colección open source de ${blocks.length} bloques React interactivos, sonidos de interfaz sintetizados y un sistema de movimiento. Copias el código a tu proyecto y es tuyo: no hay paquete que actualizar ni proveedor que envolver.`],
  ['¿Cómo lo usa mi agente de código?', 'Cada bloque trae un botón "Copiar para agente" con el código, las dependencias y las reglas de uso. El sitio publica llms.txt, un manifiesto estructurado en /r/catalog.json y un registro compatible con shadcn. Hay además un servidor MCP de solo lectura con nueve herramientas (scripts/mcp-server.mjs por stdio y /api/mcp por HTTP) y la guía AGENTS.md. Solo la skill instalable para editores sigue en desarrollo.'],
  ['¿Qué es Tacto Lab?', 'Un banco de pruebas en /lab donde combinas bloques reales, ajustas el resorte y el tema en vivo, y exportas JSX, tokens CSS o contexto para tu agente.'],
  ['¿Qué necesito instalar?', 'React 19 y la librería motion. Los iconos usan lucide-react. Los sonidos no necesitan archivos: se generan con Web Audio en el navegador.'],
  ['¿Puedo usarlo en proyectos comerciales?', 'Sí. Tacto se publica bajo licencia MIT: puedes usarlo en proyectos propios, comerciales y de clientes. Los bloques importados de Bencho conservan su atribución MIT.'],
  ['¿Respeta las preferencias de movimiento reducido?', 'Sí. Todo pasa por una sola configuración que desactiva los desplazamientos y escalas cuando el sistema pide reducir movimiento.'],
  ['¿Puedo cambiar cómo se mueve todo?', 'Sí. Hay tres ajustes —Calma, Elástico y Seco— que cambian el resorte de todos los bloques a la vez, y cinco pieles que cambian color, radios y tipografía.'],
]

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
          <div className="hero-actions"><Link to="/bloques" className="btn btn-solid" onClick={() => play('pop')}>Explorar los bloques</Link><Link to="/lab" className="btn">Abrir Lab</Link><a href={site.repo} target="_blank" rel="noopener noreferrer" className="btn">GitHub</a></div>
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
