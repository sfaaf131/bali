import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronRight, RotateCcw } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { wordsPerSecond?: number; thinkMs?: number }
const answer = 'Revisé el flujo de pago y encontré la causa: la sesión expira antes de que el banco confirme. Subí el tiempo de espera a 90 segundos y agregué un reintento con respaldo. Las 86 pruebas pasan.'.split(' ')
const thoughts = ['Leí checkout/session.ts', 'Reproduje el error con una tarjeta de prueba', 'Comparé los tiempos del proveedor']

export default function StreamText({ wordsPerSecond = 14, thinkMs = 1600 }: Props) {
  const [run, setRun] = useState(0)
  return <StreamRun key={`${run}-${thinkMs}`} wordsPerSecond={wordsPerSecond} thinkMs={thinkMs} onReplay={() => setRun((r) => r + 1)} />
}

function StreamRun({ wordsPerSecond, thinkMs, onReplay }: Required<Props> & { onReplay: () => void }) {
  const [phase, setPhase] = useState<'thinking' | 'writing' | 'done'>('thinking')
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setPhase('writing'), thinkMs)
    return () => clearTimeout(t)
  }, [thinkMs])

  useEffect(() => {
    if (phase !== 'writing') return
    const t = setInterval(() => {
      setCount((c) => {
        if (c + 1 >= answer.length) { clearInterval(t); setPhase('done'); play('pop') }
        return c + 1
      })
    }, 1000 / wordsPerSecond)
    return () => clearInterval(t)
  }, [phase, wordsPerSecond])

  return (
    <div className="tb-stream">
      <button className="tb-stream-think" aria-expanded={open} onClick={() => { setOpen(!open); play('tick') }}>
        <motion.span animate={{ rotate: open ? 90 : 0 }} style={{ display: 'inline-flex' }}><ChevronRight size={14} /></motion.span>
        <span className={phase === 'thinking' ? 'tb-shimmer' : ''}>
          {phase === 'thinking' ? 'Pensando…' : `Pensó ${(thinkMs / 1000).toFixed(1)} s`}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul className="tb-stream-thoughts" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {thoughts.map((t) => <li key={t}>{t}</li>)}
          </motion.ul>
        )}
      </AnimatePresence>
      <p className="tb-stream-text" aria-live="polite">
        {answer.slice(0, count).map((w, i) => (
          <motion.span key={i} initial={{ opacity: 0, filter: 'blur(6px)', y: 4 }} animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }} transition={{ duration: 0.35 }}>
            {w}{' '}
          </motion.span>
        ))}
        {phase === 'writing' && <span className="tb-caret" />}
      </p>
      <button className="tb-icon-btn" aria-label="Repetir" onClick={onReplay}><RotateCcw size={14} /></button>
    </div>
  )
}
