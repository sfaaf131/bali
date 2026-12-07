import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { travel?: number }
const versions = [
  'Separa los reintentos en un módulo y deja el cliente solo con la llamada.',
  'Mantén un solo archivo, pero extrae la espera a una constante con nombre.',
  'Usa una cola: cada reintento es un trabajo con su propio límite de tiempo.',
]

export default function ResponsePager({ travel = 24 }: Props) {
  const { spring } = useFeel()
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const go = (d: number) => { const n = i + d; if (n < 0 || n >= versions.length) return; setDir(d); setI(n); play('tick') }
  return (
    <div className="tb-pager" onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }}>
      <motion.div layout className="tb-pager-body" transition={spring}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.p key={i} custom={dir} variants={{ in: (d: number) => ({ x: d * travel, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -travel, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={spring}>{versions[i]}</motion.p>
        </AnimatePresence>
      </motion.div>
      <div className="tb-pager-nav" role="group" aria-label="Versiones de la respuesta">
        <button aria-label="Versión anterior" disabled={i === 0} onClick={() => go(-1)}><ChevronLeft size={14} /></button>
        <span aria-live="polite">{i + 1} / {versions.length}</span>
        <button aria-label="Versión siguiente" disabled={i === versions.length - 1} onClick={() => go(1)}><ChevronRight size={14} /></button>
        <span className="tb-pager-dots" aria-hidden>{versions.map((_, n) => <i key={n} data-on={n === i} />)}</span>
      </div>
    </div>
  )
}
