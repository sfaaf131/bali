import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { travel?: number }
const steps = [
  { name: 'Repositorio', text: 'Conecta el repositorio donde trabajará el agente.' },
  { name: 'Permisos', text: 'Elige qué comandos puede correr sin preguntar.' },
  { name: 'Modelo', text: 'Selecciona el modelo y el límite de gasto.' },
  { name: 'Listo', text: 'Todo configurado. El agente puede empezar.' },
]

export default function Stepper({ travel = 28 }: Props) {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const go = (n: number) => { const next = Math.max(0, Math.min(steps.length - 1, n)); if (next === i) return; setDir(next > i ? 1 : -1); setI(next); play(next === steps.length - 1 ? 'success' : 'tick') }
  return (
    <div className="tb-wizard">
      <ol>
        {steps.map((s, n) => (
          <li key={s.name} data-state={n < i ? 'done' : n === i ? 'now' : 'next'} aria-current={n === i ? 'step' : undefined}>
            <button onClick={() => go(n)} aria-label={`Paso ${n + 1}: ${s.name}`}>
              {n < i ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={12} /></motion.span> : n + 1}
            </button>
            {n < steps.length - 1 && <span className="tb-wizard-rail"><motion.i animate={{ scaleX: n < i ? 1 : 0 }} /></span>}
          </li>
        ))}
      </ol>
      <div className="tb-wizard-body">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div key={i} custom={dir} variants={{ in: (d: number) => ({ x: d * travel, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -travel, opacity: 0 }) }} initial="in" animate="on" exit="out">
            <strong>{steps[i].name}</strong><p>{steps[i].text}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <footer>
        <button className="tb-btn" disabled={i === 0} onClick={() => go(i - 1)}>Atrás</button>
        <button className="tb-btn tb-btn-solid" onClick={() => go(i === steps.length - 1 ? 0 : i + 1)}>{i === steps.length - 1 ? 'Reiniciar' : 'Continuar'}</button>
      </footer>
    </div>
  )
}
