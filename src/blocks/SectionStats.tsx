import { useEffect, useRef, useState } from 'react'
import { animate, useInView } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { seconds?: number }
const stats = [
  { to: 4.2, dec: 1, unit: ' M', label: 'sample events' },
  { to: 94, dec: 0, unit: ' %', label: 'sample completion' },
  { to: 12, dec: 0, unit: ' min', label: 'sample minutes' },
  { to: 310, dec: 0, unit: '', label: 'sample teams' },
]

function Stat({ to, dec, unit, label, seconds, delay, run }: (typeof stats)[number] & { seconds: number; delay: number; run: number }) {
  const ref = useRef<HTMLElement>(null)
  const seen = useInView(ref, { once: true })
  useEffect(() => {
    if (!seen || !ref.current) return
    const el = ref.current
    const fmt = (v: number) => (el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + unit)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { fmt(to); return }
    const c = animate(0, to, { duration: seconds, delay, ease: [0.16, 1, 0.3, 1], onUpdate: fmt })
    return () => c.stop()
  }, [seen, run, to, dec, unit, seconds, delay])
  return <li><strong ref={ref}>0{unit}</strong><span>{label}</span></li>
}

export default function SectionStats({ seconds = 1.6 }: Props) {
  const [run, setRun] = useState(0)
  return (
    <section className="tb-sec tb-stats">
      <ul>{stats.map((s, i) => <Stat key={s.label} {...s} seconds={seconds} delay={i * 0.12} run={run} />)}</ul>
      <button type="button" className="tb-icon-btn" aria-label="Replay count" onClick={() => { setRun((r) => r + 1); play('tick') }}><RotateCcw size={14} /></button>
    </section>
  )
}
