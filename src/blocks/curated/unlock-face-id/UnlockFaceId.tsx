// Adaptado de SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './UnlockFaceId.css'

type State = 'idle' | 'scanning' | 'ok'
const label: Record<State, string> = { idle: 'Toca para desbloquear con Face ID', scanning: 'Escaneando rostro…', ok: 'Identidad verificada' }

export function UnlockFaceId() {
  const [state, setState] = useState<State>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const reduce = useReducedMotion()
  useEffect(() => () => clearTimeout(timer.current), [])
  const scan = () => {
    if (state !== 'idle') return
    setState('scanning')
    timer.current = setTimeout(() => setState('ok'), reduce ? 400 : 1700)
  }
  return (
    <div className="cur-fid">
      <button type="button" className="cur-fid-btn" data-state={state} onClick={scan} aria-label={state === 'ok' ? 'Identidad verificada' : 'Desbloquear con Face ID'} disabled={state === 'scanning'}>
        <svg viewBox="0 0 100 100" width="104" height="104" aria-hidden>
          <motion.g animate={{ opacity: state === 'ok' ? 0 : 1, scale: state === 'ok' ? 0.8 : 1 }} style={{ originX: '50px', originY: '50px' }} transition={{ duration: 0.25 }}>
            <path d="M24 38V26a2 2 0 0 1 2-2h12M62 24h12a2 2 0 0 1 2 2v12M76 62v12a2 2 0 0 1-2 2H62M38 76H26a2 2 0 0 1-2-2V62" className="cur-fid-frame" />
            <path d="M39 42v6M61 42v6M50 42v10a3 3 0 0 1-3 3M40 63q10 8 20 0" className="cur-fid-face" />
          </motion.g>
          <motion.path d="M30 52l14 14 28-30" className="cur-fid-check" initial={false} animate={{ pathLength: state === 'ok' ? 1 : 0, opacity: state === 'ok' ? 1 : 0 }} transition={{ duration: 0.4, delay: state === 'ok' ? 0.1 : 0 }} />
          {state === 'scanning' && <motion.circle cx="50" cy="50" r="46" className="cur-fid-arc" strokeDasharray="70 220" animate={{ rotate: 360 }} style={{ originX: '50px', originY: '50px' }} transition={{ duration: 0.9, ease: 'linear', repeat: Infinity }} />}
        </svg>
      </button>
      <p className="cur-fid-label" role="status">{label[state]}</p>
      {state === 'ok' && <button type="button" className="cur-fid-reset" onClick={() => setState('idle')}>Repetir</button>}
    </div>
  )
}
