import { useEffect, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'
import { onRovingKey } from '../lib/roving'

type Props = { value?: number; delta?: number }
const ranges = ['7 d', '30 d', '90 d']
const shape = [[8, 14, 11, 19, 16, 24, 30], [20, 12, 22, 18, 27, 23, 34], [30, 26, 31, 20, 24, 15, 12]]

export default function KpiCard({ value = 12840, delta = 12 }: Props) {
  const { spring } = useFeel()
  const [range, setRange] = useState(0)
  const factor = [1, 4.2, 11.6][range]
  const d = range === 2 ? -Math.abs(delta) / 2 : delta * (range + 1) / 2
  const mv = useMotionValue(0)
  useEffect(() => { const c = animate(mv, value * factor, spring); return () => c.stop() }, [value, factor, mv, spring])
  const shown = useTransform(mv, (v) => `$${Math.round(v).toLocaleString('en-US')}`)
  const pts = shape[range].map((y, i) => `${i * 20},${40 - y}`).join(' ')
  const up = d >= 0
  return (
    <div className="tb-kpi">
      <header>
        <small>Revenue</small>
        <div className="tb-kpi-seg" role="radiogroup" aria-label="Period">
          {ranges.map((r, i) => (
            <button type="button" key={r} role="radio" aria-checked={range === i} tabIndex={range === i ? 0 : -1} onClick={() => { setRange(i); play('tick') }} onKeyDown={(e) => onRovingKey(e, ranges, r, (next) => { setRange(ranges.indexOf(next)); play('tick') })}>
              {range === i && <motion.i layoutId="tb-kpi-on" />}<span>{r}</span>
            </button>
          ))}
        </div>
      </header>
      <motion.strong>{shown}</motion.strong>
      <footer>
        <span className="tb-kpi-delta" data-up={up}>{up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{up ? '+' : ''}{d.toFixed(1)} %</span>
        <svg viewBox="0 0 120 40" aria-hidden><motion.polyline animate={{ points: pts }} data-up={up} /></svg>
      </footer>
    </div>
  )
}
