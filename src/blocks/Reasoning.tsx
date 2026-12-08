import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Brain, ChevronDown } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { stepMs?: number }
const thoughts = ['El error aparece solo con sesiones de más de una hora.', 'El token se renueva, pero el cliente guarda el anterior.', 'Falta invalidar la caché después de renovar.', 'Propongo limpiar la caché dentro de renovar().']

export default function Reasoning({ stepMs = 900 }: Props) {
  const { spring } = useFeel()
  const [n, setN] = useState(1)
  const [open, setOpen] = useState(true)
  const done = n >= thoughts.length
  useEffect(() => {
    if (done) return
    const t = setTimeout(() => { setN((v) => v + 1); if (n + 1 >= thoughts.length) setOpen(false) }, stepMs)
    return () => clearTimeout(t)
  }, [n, done, stepMs])
  return (
    <div className="tb-reason">
      <button aria-expanded={open} onClick={() => { setOpen(!open); play(open ? 'off' : 'on') }}>
        <Brain size={14} />
        <span data-busy={!done}>{done ? `Pensó ${((thoughts.length * stepMs) / 1000).toFixed(1)} s` : 'Pensando…'}</span>
        <motion.i animate={{ rotate: open ? 180 : 0 }} transition={spring}><ChevronDown size={14} /></motion.i>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring}>
            {thoughts.slice(0, n).map((t) => <motion.li key={t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>{t}</motion.li>)}
          </motion.ol>
        )}
      </AnimatePresence>
      {done && (
        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          La sesión vencía porque la caché conservaba el token viejo. <button className="tb-link" onClick={() => { setN(1); setOpen(true); play('tick') }}>Repetir</button>
        </motion.p>
      )}
    </div>
  )
}
