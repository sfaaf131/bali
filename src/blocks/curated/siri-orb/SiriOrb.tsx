// Copyright (c) 2024 Eduardo Calvo (MIT)
import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './SiriOrb.css'

const modes = [['idle', 'Idle'], ['listening', 'Listening'], ['thinking', 'Thinking']] as const
type Mode = (typeof modes)[number][0]
const tune: Record<Mode, { spin: number; scale: number; glow: number }> = { idle: { spin: 24, scale: 1, glow: 0.4 }, listening: { spin: 10, scale: 1.08, glow: 0.75 }, thinking: { spin: 3.6, scale: 0.97, glow: 1 } }

export function SiriOrb() {
  const [mode, setMode] = useState<Mode>('idle')
  const reduce = useReducedMotion()
  const t = tune[mode]
  const spin = (_k: number, dir: 1 | -1) => (reduce ? undefined : { rotate: 360 * dir })
  const loop = (k: number) => ({ duration: t.spin * k, ease: 'linear' as const, repeat: Infinity })
  return (
    <div className="cur-orb">
      <motion.div className="cur-orb-wrap" animate={{ scale: t.scale }} role="img" aria-label={`AI orb: ${modes.find(([m]) => m === mode)?.[1]}`}>
        <motion.span className="cur-orb-glow" animate={{ opacity: t.glow }} transition={{ duration: 0.5 }} aria-hidden />
        <span className="cur-orb-sphere" aria-hidden>
          <motion.span className="cur-orb-lobes" animate={spin(1, 1)} transition={loop(1)}>
            <i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" />
          </motion.span>
          <motion.span className="cur-orb-lobes inner" animate={spin(1.7, -1)} transition={loop(1.7)}>
            <i className="l1" /><i className="l3" />
          </motion.span>
          <span className="cur-orb-sheen" />
        </span>
      </motion.div>
      <div className="cur-orb-modes" role="radiogroup" aria-label="Orb state">
        {modes.map(([m, label], i) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} tabIndex={mode === m ? 0 : -1} onClick={() => setMode(m)}
            onKeyDown={(e) => {
              const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
              const next = e.key === 'Home' ? 0 : e.key === 'End' ? modes.length - 1 : delta ? (i + delta + modes.length) % modes.length : -1
              if (next < 0) return
              e.preventDefault()
              setMode(modes[next][0])
              e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')?.[next]?.focus()
            }}>{label}</button>
        ))}
      </div>
    </div>
  )
}
