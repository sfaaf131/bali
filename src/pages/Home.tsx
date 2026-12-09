import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { blocks, bySlug, featured, type Block } from '../blocks'
import BlockCard from '../ui/BlockCard'
import Masonry from '../ui/Masonry'
import { CopyButton } from '../ui/bits'

const quick = [['cli', 'CLI'], ['mcp', 'MCP HTTP'], ['llms', 'llms.txt']] as const

function Quickstart() {
  const [tab, setTab] = useState<(typeof quick)[number][0]>('cli')
  const origin = window.location.origin
  const text = { cli: `npx shadcn@latest add ${origin}/r/huddle.json`, mcp: `${origin}/api/mcp`, llms: `${origin}/llms.txt` }[tab]
  return (
    <div className="quickstart">
      <div className="quickstart-tabs" role="tablist" aria-label="Conectar un agente">
        {quick.map(([key, label]) => <button key={key} type="button" role="tab" id={`qs-tab-${key}`} aria-selected={tab === key} aria-controls="qs-panel" onClick={() => setTab(key)}>{label}</button>)}
      </div>
      <div className="command" role="tabpanel" id="qs-panel" aria-labelledby={`qs-tab-${tab}`}>{tab === 'cli' && <span className="command-prompt">$</span>}<code>{text}</code><CopyButton text={text} label="" className="command-copy" /></div>
    </div>
  )
}

const faqs = [
  ['¿Qué es Tacto?', `Una colección open source de ${blocks.length} bloques React interactivos, y un sistema de movimiento. Copias el código a tu proyecto y es tuyo: no hay paquete que actualizar ni proveedor que envolver.`],
  ['¿Cómo instalo un bloque o conecto mi agente?', 'Cada bloque se instala con un comando de shadcn (`npx shadcn@latest add <origen>/r/<bloque>.json`) y trae su botón "Copiar para agente". Tu agente puede leer /llms.txt y /r/catalog.json, o conectarse al servidor MCP de solo lectura en /api/mcp (9 herramientas, también por stdio con scripts/mcp-server.mjs). Solo la skill instalable para editores sigue en desarrollo.'],
  ['¿Qué necesito instalar?', 'React 19 y la librería motion. Los iconos usan lucide-react.'],
  ['¿Puedo usarlo en proyectos comerciales?', 'Sí. Tacto se publica bajo licencia MIT: puedes usarlo en proyectos propios, comerciales y de clientes. Los bloques importados de Bencho conservan su atribución MIT.'],
  ['¿Respeta las preferencias de movimiento reducido?', 'Sí. Todo pasa por una sola configuración que desactiva los desplazamientos y escalas cuando el sistema pide reducir movimiento.'],
  ['¿Puedo cambiar cómo se mueve todo?', 'Sí. Hay tres ajustes —Calma, Elástico y Seco— que cambian el resorte de todos los bloques a la vez, y cinco pieles que cambian color, radios y tipografía.'],
]


export default function Home() {
  const [faq, setFaq] = useState<number | null>(null)
  const shown = featured.map((s) => bySlug(s)).filter((b): b is Block => !!b)
  return (
    <>
      <section className="hero">
        <i className="hero-dots" data-side="l" aria-hidden /><i className="hero-dots" data-side="r" aria-hidden />
        <motion.h1 className="display" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>Bloques de interfaz vivos <br />para agentes de código</motion.h1>
        <motion.p className="lead" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.08 }}>
          <b>{blocks.length} componentes React open source</b>, vivos y ajustables, listos para copiar en cualquier proyecto.
        </motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
          <Link to="/bloques" className="btn btn-solid">Explorar los bloques</Link>
        </motion.div>
      </section>

      <section className="bleed">
        <Masonry>
          {shown.map((b, i) => <BlockCard key={b.slug} block={b} index={i} />)}
        </Masonry>
        <div className="more"><Link to="/bloques" className="btn">Todos los bloques</Link></div>
        <Quickstart />
      </section>

      <section className="faq">
        <h2>Preguntas</h2>
        {faqs.map(([q, a], i) => (
          <div key={q} className="faq-item" data-open={faq === i}>
            <button type="button" aria-expanded={faq === i} onClick={() => { setFaq(faq === i ? null : i) }}>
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
