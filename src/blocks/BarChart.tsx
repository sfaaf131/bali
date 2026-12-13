import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Shuffle } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { bars?: number; round?: number }
const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const fullDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const make = (n: number, seed: number) => Array.from({ length: n }, (_, i) => 18 + ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1 * 80)

export default function BarChart({ bars = 7, round = 8 }: Props) {
  const [seed, setSeed] = useState(1)
  const [hover, setHover] = useState<number | null>(null)
  const count = Math.max(1, Math.round(Number.isFinite(bars) ? bars : 7))
  const data = useMemo(() => make(count, seed), [count, seed])
  const peak = data.indexOf(Math.max(...data))
  const currentHover = hover !== null && hover >= 0 && hover < data.length ? hover : null
  if (hover !== null && currentHover === null) setHover(null)
  const active = currentHover ?? peak
  return (
    <div className="tb-chart">
      <header>
        <div><small>Requests per day</small><strong>{Math.round(data[active] * 124).toLocaleString('en-US')}</strong></div>
        <button type="button" className="tb-icon-btn" aria-label="Shuffle data" onClick={() => { play('whoosh'); setSeed((s) => s + 1) }}><Shuffle size={15} /></button>
      </header>
      <div className="tb-bars" role="img" aria-label="Bar chart of requests per day" onPointerLeave={() => setHover(null)}>
        {data.map((v, i) => (
          <div key={i} className="tb-bar-col" onPointerEnter={() => { setHover(i); play('tick') }}>
            <motion.span className="tb-bar" data-on={i === active} style={{ borderRadius: `${round}px ${round}px 3px 3px` }}
              initial={{ height: '0%' }} animate={{ height: `${v}%` }} transition={{ delay: i * 0.03 }} />
            <small>{days[i % 7]}</small>
          </div>
        ))}
      </div>
      <table className="tb-sr">
        <caption>Requests per day</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Requests</th></tr></thead>
        <tbody>{data.map((v, i) => <tr key={i}><th scope="row">{fullDays[i % fullDays.length]}</th><td>{Math.round(v * 124).toLocaleString('en-US')}</td></tr>)}</tbody>
      </table>
    </div>
  )
}
