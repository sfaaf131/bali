import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { steps?: number; sweep?: number }

export default function Knob({ steps = 20, sweep = 270 }: Props) {
  const [v, setV] = useState(Math.round(steps * 0.35))
  const [prevSteps, setPrevSteps] = useState(steps)
  if (prevSteps !== steps) {
    setPrevSteps(steps)
    setV((cur) => Math.max(0, Math.min(steps, cur)))
  }
  const start = useRef<{ y: number; v: number } | null>(null)
  const set = (next: number) => setV((cur) => { const n = Math.max(0, Math.min(steps, next)); if (n !== cur) play('tick'); return n })
  const angle = -sweep / 2 + (v / steps) * sweep
  return (
    <div className="tb-knob">
      <div className="tb-knob-dial" role="slider" tabIndex={0} aria-label="Model temperature" aria-valuemin={0} aria-valuemax={steps} aria-valuenow={v}
        onPointerDown={(e) => { start.current = { y: e.clientY, v }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => start.current && set(start.current.v + Math.round((start.current.y - e.clientY) / 6))}
        onPointerUp={() => (start.current = null)}
        aria-valuetext={(v / steps).toFixed(2)}
        onKeyDown={(e) => {
          const next = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? v + 1
            : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? v - 1
            : e.key === 'PageUp' ? v + 5 : e.key === 'PageDown' ? v - 5
            : e.key === 'Home' ? 0 : e.key === 'End' ? steps : null
          if (next === null) return
          e.preventDefault()
          set(next)
        }}>
        {Array.from({ length: steps + 1 }, (_, i) => (
          <i key={i} data-on={i <= v} style={{ transform: `rotate(${-sweep / 2 + (i / steps) * sweep}deg) translateY(-52px)` }} />
        ))}
        <motion.span className="tb-knob-cap" animate={{ rotate: angle }}><b /></motion.span>
      </div>
      <div><strong>{(v / steps).toFixed(2)}</strong><small>Temperature · drag</small></div>
    </div>
  )
}
