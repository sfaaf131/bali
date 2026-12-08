import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check, RotateCcw, Terminal, X } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { thinkMs?: number }
type Phase = 'idle' | 'thinking' | 'approval' | 'done' | 'denied'

const summary: Record<Phase, string> = {
  idle: 'Agente listo', thinking: 'Analizando 3 archivos', approval: 'El agente pide permiso para ejecutar git push origin main',
  done: 'Desplegado en 1.4 segundos', denied: 'Ejecución cancelada',
}

export default function MorphPill({ thinkMs = 1500 }: Props) {
  const { spring } = useFeel()
  const reduced = useReducedMotion()
  const [phase, setPhase] = useState<Phase>('idle')
  const [elapsed, setElapsed] = useState(0)
  const pill = useRef<HTMLDivElement>(null)
  const refocus = useRef(false)

  useEffect(() => {
    if (phase !== 'thinking') return
    const t0 = performance.now()
    const tick = setInterval(() => setElapsed((performance.now() - t0) / 1000), 100)
    const next = setTimeout(() => setPhase('approval'), thinkMs)
    return () => { clearInterval(tick); clearTimeout(next) }
  }, [phase, thinkMs])
  useEffect(() => {
    if (!refocus.current) return
    refocus.current = false
    const target = pill.current?.querySelector<HTMLElement>('button') ?? pill.current
    target?.focus()
  }, [phase])

  const go = (next: Phase, sound: 'on' | 'success' | 'error' | 'tick') => {
    refocus.current = true
    if (next === 'thinking') setElapsed(0)
    setPhase(next)
    play(sound)
  }

  return (
    <div className="tb-pill-host">
      <motion.div ref={pill} layout className="tb-pill" data-phase={phase} tabIndex={-1} style={{ borderRadius: 26 }} transition={spring}>
        <motion.div key={phase} layout="position" className="tb-pill-in" initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          {phase === 'idle' && (
            <>
              <i className="tb-pill-dot" aria-hidden />
              <span>Agente listo</span>
              <button type="button" className="tb-pill-btn" onClick={() => go('thinking', 'on')}>Ejecutar</button>
            </>
          )}
          {phase === 'thinking' && (
            <>
              <span className="tb-pill-bars" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <motion.i key={i} initial={false} animate={reduced ? { scaleY: 0.6 } : { scaleY: [0.3, 1, 0.5, 0.9, 0.3] }} transition={{ repeat: Infinity, duration: 0.9 + i * 0.13, ease: 'easeInOut' }} />
                ))}
              </span>
              <span>Analizando 3 archivos…</span>
              <output className="tb-pill-time">{elapsed.toFixed(1)} s</output>
            </>
          )}
          {phase === 'approval' && (
            <div className="tb-pill-ask">
              <p><Terminal size={14} aria-hidden /> El agente pide ejecutar</p>
              <code>git push origin main</code>
              <div>
                <button type="button" className="tb-pill-btn tb-pill-ghost" onClick={() => go('denied', 'error')}>Denegar</button>
                <button type="button" className="tb-pill-btn" onClick={() => go('done', 'success')}>Permitir</button>
              </div>
            </div>
          )}
          {(phase === 'done' || phase === 'denied') && (
            <>
              {phase === 'done' ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}
              <span>{phase === 'done' ? 'Desplegado en 1.4 s' : 'Cancelado'}</span>
              <button type="button" className="tb-pill-icon" aria-label="Repetir la demostración" onClick={() => go('idle', 'tick')}><RotateCcw size={14} aria-hidden /></button>
            </>
          )}
        </motion.div>
      </motion.div>
      <span className="tb-sr" role="status">{summary[phase]}</span>
    </div>
  )
}
