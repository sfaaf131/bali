import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Minus, Plus } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { step?: number; max?: number }

export default function NumberStepper({ step = 1, max = 20 }: Props) {
  const [n, setN] = useState(4)
  const [dir, setDir] = useState(1)
  const timer = useRef(0)
  const bump = (d: number) => setN((v) => {
    const next = Math.max(0, Math.min(max, v + d * step))
    if (next === v) { play('error'); return v }
    play('tick'); setDir(d); return next
  })
  const hold = (d: number) => { bump(d); timer.current = window.setTimeout(() => { timer.current = window.setInterval(() => bump(d), 90) }, 380) }
  const stop = () => { clearTimeout(timer.current); clearInterval(timer.current) }
  return (
    <div className="tb-stepper" role="group" aria-label="Puestos del equipo">
      <motion.button whileTap={{ scale: 0.88 }} aria-label="Restar" disabled={n <= 0} onPointerDown={() => hold(-1)} onPointerUp={stop} onPointerLeave={stop}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && bump(-1)}><Minus size={16} /></motion.button>
      <span className="tb-stepper-num" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.b key={n} custom={dir} variants={{ in: (d: number) => ({ y: d * 18, opacity: 0, filter: 'blur(3px)' }), on: { y: 0, opacity: 1, filter: 'blur(0px)' }, out: (d: number) => ({ y: d * -18, opacity: 0, filter: 'blur(3px)' }) }}
            initial="in" animate="on" exit="out" transition={{ duration: 0.18 }}>{n}</motion.b>
        </AnimatePresence>
        <small>puestos</small>
      </span>
      <motion.button whileTap={{ scale: 0.88 }} aria-label="Sumar" disabled={n >= max} onPointerDown={() => hold(1)} onPointerUp={stop} onPointerLeave={stop}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && bump(1)}><Plus size={16} /></motion.button>
    </div>
  )
}
