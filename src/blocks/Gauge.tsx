import { useEffect } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useFeel } from '../lib/feel'

type Props = { value?: number; ticks?: number }
const R = 70, C = Math.PI * R

export default function Gauge({ value = 68, ticks = 21 }: Props) {
  const { spring } = useFeel()
  const mv = useMotionValue(0)
  useEffect(() => { const c = animate(mv, value, spring); return () => c.stop() }, [value, mv, spring])
  const offset = useTransform(mv, (v) => C - (C * Math.max(0, Math.min(100, v))) / 100)
  const angle = useTransform(mv, (v) => -90 + (Math.max(0, Math.min(100, v)) / 100) * 180)
  const label = useTransform(mv, (v) => `${Math.round(v)}`)
  return (
    <div className="tb-gauge">
      <svg viewBox="0 0 180 104" role="img" aria-label={`Puntaje de rendimiento: ${value} de 100`}>
        {Array.from({ length: ticks }, (_, i) => {
          const a = Math.PI - (i / (ticks - 1)) * Math.PI
          return <line key={i} className="tb-gauge-tick" data-on={i / (ticks - 1) <= value / 100} x1={90 + Math.cos(a) * 82} y1={92 - Math.sin(a) * 82} x2={90 + Math.cos(a) * 88} y2={92 - Math.sin(a) * 88} />
        })}
        <path d="M20,92 A70,70 0 0 1 160,92" className="tb-gauge-rail" />
        <motion.path d="M20,92 A70,70 0 0 1 160,92" className="tb-gauge-arc" strokeDasharray={C} style={{ strokeDashoffset: offset }} />
        <motion.g style={{ rotate: angle, transformOrigin: '90px 92px' }}><line x1="90" y1="92" x2="90" y2="38" className="tb-gauge-needle" /></motion.g>
        <circle cx="90" cy="92" r="6" className="tb-gauge-hub" />
      </svg>
      <div><motion.strong>{label}</motion.strong><small>Rendimiento</small></div>
    </div>
  )
}
