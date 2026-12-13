import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { max?: number; gap?: number }

export default function RangeSlider({ max = 100, gap = 10 }: Props) {
  const { spring } = useFeel()
  max = Math.max(1, Math.round(Number.isFinite(max) ? max : 100))
  gap = Math.min(Math.max(0, max - 1), Math.max(0, Number.isFinite(gap) ? gap : 10))
  const [v, setV] = useState<[number, number]>([Math.round(max * 0.2), Math.round(max * 0.7)])
  const [limits, setLimits] = useState({ max, gap })
  if (limits.max !== max || limits.gap !== gap) {
    setLimits({ max, gap })
    setV((cur) => {
      const high = Math.min(cur[1], max)
      const low = Math.max(0, Math.min(cur[0], high - gap))
      return low === cur[0] && high === cur[1] ? cur : [low, high]
    })
  }
  const [held, setHeld] = useState<number | null>(null)
  const track = useRef<HTMLDivElement>(null)
  const set = (i: number, n: number) => setV((cur) => {
    const next: [number, number] = [...cur]
    next[i] = i === 0 ? Math.max(0, Math.min(n, cur[1] - gap)) : Math.min(max, Math.max(n, cur[0] + gap))
    if (next[i] !== cur[i] && next[i] % 5 === 0) play('tick')
    return next
  })
  const fromPointer = (e: React.PointerEvent) => { const r = track.current!.getBoundingClientRect(); return Math.round(((e.clientX - r.left) / r.width) * max) }
  const down = (e: React.PointerEvent) => {
    const n = fromPointer(e), i = Math.abs(n - v[0]) <= Math.abs(n - v[1]) ? 0 : 1
    e.currentTarget.setPointerCapture(e.pointerId); setHeld(i); set(i, n); play('lift')
  }
  const release = () => { if (held !== null) play('drop'); setHeld(null) }
  const pct = (n: number) => `${(n / max) * 100}%`
  return (
    <div className="tb-range">
      <header><span>Token budget</span><output>{v[0]}k – {v[1]}k</output></header>
      <div ref={track} className="tb-range-track" onPointerDown={down} onPointerMove={(e) => held !== null && set(held, fromPointer(e))} onPointerUp={release} onPointerCancel={() => setHeld(null)}>
        <i style={{ left: pct(v[0]), right: `${100 - (v[1] / max) * 100}%` }} />
        {v.map((n, i) => (
          <span key={i} className="tb-range-thumb" style={{ left: pct(n) }}>
            <motion.b role="slider" tabIndex={0} aria-label={i === 0 ? 'Minimum token budget' : 'Maximum token budget'} aria-valuemin={0} aria-valuemax={max} aria-valuenow={n} aria-valuetext={`${n}k`}
              animate={{ scale: held === i ? 1.25 : 1 }} transition={spring}
              onKeyDown={(e) => {
                const next = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? n + 1
                  : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? n - 1
                  : e.key === 'PageUp' ? n + 10 : e.key === 'PageDown' ? n - 10
                  : e.key === 'Home' ? 0 : e.key === 'End' ? max : null
                if (next === null) return
                e.preventDefault()
                set(i, next)
              }} />
          </span>
        ))}
      </div>
    </div>
  )
}
