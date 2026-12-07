import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { travel?: number }
const tabs = [
  { id: 'resumen', label: 'Resumen', title: '12 archivos cambiados', body: 'El agente refactorizó el cliente de pagos y agregó 9 pruebas.' },
  { id: 'diff', label: 'Diff', title: '+248 / −91 líneas', body: 'La mayor parte del cambio está en checkout/session.ts.' },
  { id: 'pruebas', label: 'Pruebas', title: '86 de 86 pasando', body: 'La suite completa corrió en 41 segundos.' },
]

export default function SlideTabs({ travel = 18 }: Props) {
  const id = useId()
  const { spring } = useFeel()
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const go = (i: number) => { if (i === index) return; setDir(i > index ? 1 : -1); setIndex(i); play('tick') }
  const tab = tabs[index]
  return (
    <div className="tb-tabs">
      <div className="tb-tabs-list" role="tablist">
        {tabs.map((t, i) => (
          <button key={t.id} role="tab" aria-selected={i === index} className="tb-tab" onClick={() => go(i)}>
            {i === index && <motion.span layoutId={`${id}-pill`} className="tb-tab-pill" />}
            <span>{t.label}</span>
          </button>
        ))}
      </div>
      <div className="tb-tabs-panel" role="tabpanel">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={tab.id}
            custom={dir}
            initial={{ opacity: 0, x: dir * travel, filter: 'blur(4px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -dir * travel, filter: 'blur(4px)' }}
            transition={{ ...spring, filter: { duration: 0.2 }, opacity: { duration: 0.2 } }}
          >
            <strong>{tab.title}</strong>
            <p>{tab.body}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
