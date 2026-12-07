import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Shuffle } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { bars?: number; round?: number }
const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D', 'L', 'M', 'X', 'J', 'V']
const make = (n: number, seed: number) => Array.from({ length: n }, (_, i) => 18 + ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1 * 80)

export default function BarChart({ bars = 7, round = 8 }: Props) {
  const [seed, setSeed] = useState(1)
  const [hover, setHover] = useState<number | null>(null)
  const data = useMemo(() => make(bars, seed), [bars, seed])
  const peak = data.indexOf(Math.max(...data))
  const active = hover ?? peak
  return (
    <div className="tb-chart">
      <header>
        <div><small>Peticiones por día</small><strong>{Math.round(data[active] * 124).toLocaleString('es')}</strong></div>
        <button className="tb-icon-btn" aria-label="Cambiar datos" onClick={() => { play('whoosh'); setSeed((s) => s + 1) }}><Shuffle size={15} /></button>
      </header>
      <div className="tb-bars" role="img" aria-label="Gráfico de barras de peticiones por día" onPointerLeave={() => setHover(null)}>
        {data.map((v, i) => (
          <div key={i} className="tb-bar-col" onPointerEnter={() => { setHover(i); play('tick') }}>
            <motion.span className="tb-bar" data-on={i === active} style={{ borderRadius: `${round}px ${round}px 3px 3px` }}
              initial={{ height: '0%' }} animate={{ height: `${v}%` }} transition={{ delay: i * 0.03 }} />
            <small>{days[i % days.length]}</small>
          </div>
        ))}
      </div>
    </div>
  )
}
