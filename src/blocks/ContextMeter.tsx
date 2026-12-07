import { useEffect, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { Shrink } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { used?: number; warnAt?: number; windowK?: number }
const parts = [
  { label: 'Sistema', share: 0.08, tone: 'var(--ink)' },
  { label: 'Historial', share: 0.46, tone: 'var(--accent)' },
  { label: 'Herramientas', share: 0.28, tone: 'var(--muted)' },
  { label: 'Archivos', share: 0.18, tone: 'var(--line-strong)' },
]

export default function ContextMeter({ used = 72, warnAt = 80, windowK = 200 }: Props) {
  const { spring } = useFeel()
  const [pct, setPct] = useState(used)
  useEffect(() => setPct(used), [used])
  const mv = useMotionValue(0)
  useEffect(() => { const c = animate(mv, pct, spring); return () => c.stop() }, [pct, mv, spring])
  const R = 34
  const C = 2 * Math.PI * R
  const dash = useTransform(mv, (v) => C - (C * Math.max(0, Math.min(100, v))) / 100)
  const shown = useTransform(mv, (v) => `${Math.round(v)}%`)
  const tokens = useTransform(mv, (v) => `${((v / 100) * windowK).toFixed(1)}k de ${windowK}k tokens`)
  const warn = pct >= warnAt

  return (
    <div className="tb-meter" data-warn={warn}>
      <div className="tb-meter-top">
        <svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label={`Contexto usado: ${pct}%`}>
          <circle cx="42" cy="42" r={R} className="tb-meter-rail" />
          <motion.circle cx="42" cy="42" r={R} className="tb-meter-arc" strokeDasharray={C} style={{ strokeDashoffset: dash }} />
          <motion.text x="42" y="47" textAnchor="middle" className="tb-meter-num">{shown}</motion.text>
        </svg>
        <div>
          <strong>Ventana de contexto</strong>
          <motion.span className="tb-meter-sub">{tokens}</motion.span>
          <span className="tb-meter-badge">{warn ? 'Cerca del límite' : 'Con espacio'}</span>
        </div>
      </div>
      <div className="tb-meter-bar">
        {parts.map((p) => (
          <motion.span key={p.label} title={p.label} style={{ background: p.tone }} animate={{ width: `${p.share * pct}%` }} />
        ))}
      </div>
      <ul className="tb-meter-legend">
        {parts.map((p) => <li key={p.label}><i style={{ background: p.tone }} />{p.label}</li>)}
      </ul>
      <motion.button
        className="tb-btn"
        whileTap={{ scale: 0.97 }}
        onClick={() => { play(pct > 30 ? 'whoosh' : 'pop'); setPct((p) => (p > 30 ? 24 : used)) }}
      >
        <Shrink size={15} /> {pct > 30 ? 'Compactar' : 'Restaurar'}
      </motion.button>
    </div>
  )
}
