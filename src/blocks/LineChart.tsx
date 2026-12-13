import { useId, useMemo, useState } from 'react'
import { motion } from 'motion/react'

type Props = { points?: number; smooth?: number }
const W = 300, H = 120

export default function LineChart({ points = 12, smooth = 35 }: Props) {
  const id = useId()
  const [hover, setHover] = useState<number | null>(null)
  const count = Math.max(2, Math.round(Number.isFinite(points) ? points : 12))
  const data = useMemo(() => Array.from({ length: count }, (_, i) => 30 + i * (50 / count) + Math.sin(i * 1.7) * 16 + Math.cos(i * 0.6) * 9), [count])
  const xy = data.map((v, i) => [(i / (count - 1)) * W, H - (v / 110) * H] as const)
  const k = smooth / 100
  const d = xy.reduce((acc, [x, y], i) => {
    if (i === 0) return `M${x},${y}`
    const [px, py] = xy[i - 1], dx = (x - px) * k
    return `${acc} C${px + dx},${py} ${x - dx},${y} ${x},${y}`
  }, '')
  const currentHover = hover !== null && hover >= 0 && hover < data.length ? hover : null
  if (hover !== null && currentHover === null) setHover(null)
  const i = currentHover ?? data.length - 1
  return (
    <div className="tb-chart">
      <header><div><small>Average latency</small><strong>{Math.round(420 - data[i] * 2.6)} ms</strong></div><span className="tb-chart-delta">−18 %</span></header>
      <svg viewBox={`0 0 ${W} ${H}`} className="tb-line" role="img" aria-label="Average latency over the last few hours"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          if (r.width <= 0) return
          const last = data.length - 1
          setHover(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) / r.width) * last))))
        }}
        onPointerLeave={() => setHover(null)}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity="0.28" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
        <motion.path key={`a${d}`} d={`${d} L${W},${H} L0,${H} Z`} fill={`url(#${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.5 }} />
        <motion.path key={d} d={d} className="tb-line-path" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }} />
        <motion.line className="tb-line-guide" y1="0" y2={H} animate={{ x1: xy[i][0], x2: xy[i][0], opacity: currentHover === null ? 0 : 1 }} />
        <motion.circle r="4.5" className="tb-line-dot" animate={{ cx: xy[i][0], cy: xy[i][1] }} />
      </svg>
      <table className="tb-sr">
        <caption>Average latency samples</caption>
        <thead><tr><th scope="col">Sample</th><th scope="col">Latency</th></tr></thead>
        <tbody>{data.map((v, n) => <tr key={n}><th scope="row">{n + 1}</th><td>{Math.round(420 - v * 2.6)} ms</td></tr>)}</tbody>
      </table>
    </div>
  )
}
