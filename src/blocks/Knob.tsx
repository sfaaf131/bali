import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { play } from '../lib/sound'

type Props = { steps?: number; sweep?: number }

export default function Knob({ steps = 20, sweep = 270 }: Props) {
  const [v, setV] = useState(Math.round(steps * 0.35))
  const start = useRef<{ y: number; v: number } | null>(null)
  const set = (next: number) => setV((cur) => { const n = Math.max(0, Math.min(steps, next)); if (n !== cur) play('tick'); return n })
  const angle = -sweep / 2 + (v / steps) * sweep
  return (
    <div className="tb-knob">
      <div className="tb-knob-dial" role="slider" tabIndex={0} aria-label="Temperatura del modelo" aria-valuemin={0} aria-valuemax={steps} aria-valuenow={v}
        onPointerDown={(e) => { start.current = { y: e.clientY, v }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => start.current && set(start.current.v + Math.round((start.current.y - e.clientY) / 6))}
        onPointerUp={() => (start.current = null)}
        onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowRight') set(v + 1); if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') set(v - 1) }}>
        {Array.from({ length: steps + 1 }, (_, i) => (
          <i key={i} data-on={i <= v} style={{ transform: `rotate(${-sweep / 2 + (i / steps) * sweep}deg) translateY(-52px)` }} />
        ))}
        <motion.span className="tb-knob-cap" animate={{ rotate: angle }}><b /></motion.span>
      </div>
      <div><strong>{(v / steps).toFixed(2)}</strong><small>Temperatura · arrastra</small></div>
    </div>
  )
}
