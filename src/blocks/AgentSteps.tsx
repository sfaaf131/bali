import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { stepMs?: number }
const steps = ['Leer el repositorio', 'Planear los cambios', 'Editar 4 archivos', 'Correr las pruebas', 'Abrir el pull request']

export default function AgentSteps({ stepMs = 1100 }: Props) {
  const [run, setRun] = useState(0)
  return <AgentStepsRun key={`${run}-${stepMs}`} stepMs={stepMs} onReplay={() => setRun((r) => r + 1)} />
}

function AgentStepsRun({ stepMs, onReplay }: { stepMs: number; onReplay: () => void }) {
  const [at, setAt] = useState(0)

  useEffect(() => {
    const t = setInterval(() => {
      setAt((a) => {
        if (a + 1 >= steps.length) { clearInterval(t); play('success'); return steps.length }
        play('tick')
        return a + 1
      })
    }, stepMs)
    return () => clearInterval(t)
  }, [stepMs])

  return (
    <div className="tb-steps">
      <header>
        <strong>{at >= steps.length ? 'Tarea terminada' : 'Agente trabajando'}</strong>
        <span>{Math.min(at, steps.length)}/{steps.length}</span>
        <button className="tb-icon-btn" aria-label="Repetir" onClick={onReplay}><RotateCcw size={14} /></button>
      </header>
      <div className="tb-steps-bar"><motion.span animate={{ width: `${(Math.min(at, steps.length) / steps.length) * 100}%` }} /></div>
      <ol>
        {steps.map((s, i) => {
          const state = i < at ? 'done' : i === at ? 'now' : 'next'
          return (
            <motion.li key={s} data-state={state} animate={{ opacity: state === 'next' ? 0.45 : 1 }}>
              <span className="tb-steps-mark">
                {state === 'done' ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <motion.path d="M2.5 7.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3 }} />
                  </svg>
                ) : state === 'now' ? <span className="tb-spinner" /> : null}
              </span>
              <span className={state === 'now' ? 'tb-shimmer' : ''}>{s}</span>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}
