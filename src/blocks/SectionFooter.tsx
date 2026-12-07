import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { shift?: number }
const cols = [
  { title: 'Producto', links: ['Agentes', 'Revisión', 'Integraciones'] },
  { title: 'Recursos', links: ['Documentación', 'Guías', 'Estado'] },
  { title: 'Empresa', links: ['Nosotros', 'Contacto', 'Prensa'] },
]

export default function SectionFooter({ shift = 4 }: Props) {
  const { spring } = useFeel()
  const [hover, setHover] = useState<string | null>(null)
  return (
    <footer className="tb-sec tb-foot">
      <div className="tb-foot-top">
        <div className="tb-foot-brand"><span><i /></span><strong>Marca</strong><p>Agentes que entregan software revisable.</p></div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h3>{c.title}</h3>
            {c.links.map((l) => (
              <a key={l} href="#" onClick={(e) => { e.preventDefault(); play('tick') }} onPointerEnter={() => setHover(l)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(l)} onBlur={() => setHover(null)}>
                <motion.span animate={{ x: hover === l ? shift : 0 }} transition={spring}>{l}</motion.span>
                <motion.i animate={{ opacity: hover === l ? 1 : 0, x: hover === l ? 0 : -4 }} transition={spring}><ArrowUpRight size={12} /></motion.i>
              </a>
            ))}
          </nav>
        ))}
      </div>
      <div className="tb-foot-word" aria-hidden>{'marca'.split('').map((ch, i) => <motion.span key={i} whileHover={{ y: -8 }} transition={spring}>{ch}</motion.span>)}</div>
      <small>© 2026 Marca · Todos los sistemas operativos</small>
    </footer>
  )
}
