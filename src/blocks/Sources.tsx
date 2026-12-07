import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { overlap?: number }
const sources = [
  { site: 'docs.ejemplo.dev', title: 'Tiempos de espera del cliente de pagos', hue: 18 },
  { site: 'github.com', title: 'Issue 482: la sesión expira antes del banco', hue: 220 },
  { site: 'blog.ejemplo.dev', title: 'Reintentos con respaldo exponencial', hue: 150 },
  { site: 'rfc.ejemplo.org', title: 'Idempotencia en peticiones de cobro', hue: 280 },
]

export default function Sources({ overlap = 9 }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <motion.div layout className="tb-sources" data-open={open}>
      <motion.button layout="position" className="tb-sources-head" aria-expanded={open} onClick={() => { setOpen(!open); play(open ? 'off' : 'on') }}>
        <span className="tb-sources-dots">
          {sources.map((s, i) => <motion.i key={s.site} animate={{ marginLeft: i === 0 ? 0 : open ? 4 : -overlap }} style={{ background: `oklch(0.7 0.15 ${s.hue})`, zIndex: sources.length - i }}>{s.site[0].toUpperCase()}</motion.i>)}
        </span>
        {sources.length} fuentes
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {sources.map((s, i) => (
              <motion.li key={s.site} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <b>{i + 1}</b><span><strong>{s.title}</strong><small>{s.site}</small></span>
              </motion.li>
            ))}
          </motion.ol>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
