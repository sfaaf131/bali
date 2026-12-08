import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { detents?: number; initial?: number }

const SIZE = 156, C = SIZE / 2, SWEEP = 135, TRACK = 72
const presets = [25, 50, 75, 100]
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const toAngle = (v: number) => -SWEEP + (v / 100) * SWEEP * 2
const polar = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const
}
const arc = (r: number, from: number, to: number) => {
  const [x1, y1] = polar(r, from), [x2, y2] = polar(r, to)
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

export default function TactileDial({ detents = 24, initial = 65 }: Props) {
  return <Dial key={initial} detents={detents} initial={initial} />
}

function Dial({ detents, initial }: Required<Props>) {
  const { springConfig } = useFeel()
  const reduced = useReducedMotion()
  const start = clamp(Math.round(initial), 0, 100)
  const [value, setValue] = useState(start)
  const latest = useRef(start)
  const drag = useRef<{ y: number; v: number } | null>(null)
  const face = useRef<HTMLDivElement>(null)
  const angle = useSpring(toAngle(start), springConfig)
  const arcPath = useTransform(angle, (a) => arc(TRACK, -SWEEP, clamp(a, -SWEEP, SWEEP)))
  const idx = Math.round((value / 100) * detents)
  const major = Math.max(2, Math.round(detents / 4))

  const snap = (v: number) => (Math.round((clamp(v, 0, 100) / 100) * detents) / detents) * 100
  const commit = (next: number) => {
    const v = clamp(Math.round(next), 0, 100)
    const before = latest.current
    if (v === before) return
    if (Math.round((v / 100) * detents) !== Math.round((before / 100) * detents)) play('tick')
    latest.current = v
    setValue(v)
    if (reduced) angle.jump(toAngle(v))
    else angle.set(toAngle(v))
  }
  const step = (n: number) => commit(snap(((Math.round((latest.current / 100) * detents) + n) / detents) * 100))

  const track = (e: PointerEvent) => {
    const box = face.current?.getBoundingClientRect()
    if (!box) return
    const dx = e.clientX - (box.left + box.width / 2), dy = e.clientY - (box.top + box.height / 2)
    if (Math.hypot(dx, dy) < 22) {
      if (drag.current) commit(snap(drag.current.v + (drag.current.y - e.clientY) * 0.6))
      return
    }
    const deg = (Math.atan2(dx, -dy) * 180) / Math.PI
    if (Math.abs(deg) > SWEEP) return
    const next = snap(((deg + SWEEP) / (SWEEP * 2)) * 100)
    if (Math.abs(next - latest.current) > 50) return
    commit(next)
  }
  const onKey = (e: KeyboardEvent) => {
    const keys: Record<string, () => void> = {
      ArrowUp: () => step(1), ArrowRight: () => step(1), ArrowDown: () => step(-1), ArrowLeft: () => step(-1),
      PageUp: () => step(4), PageDown: () => step(-4), Home: () => commit(0), End: () => commit(100),
    }
    const run = keys[e.key]
    if (run) { e.preventDefault(); run() }
  }
  const preset = (n: number) => { play(n > latest.current ? 'on' : 'off'); commit(n) }

  return (
    <div className="tb-dial">
      <div
        ref={face} className="tb-dial-face" role="slider" tabIndex={0} aria-label="Dial con muescas"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`${value} %`}
        onKeyDown={onKey}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { y: e.clientY, v: latest.current }; track(e) }}
        onPointerMove={(e) => { if (drag.current) track(e) }}
        onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden>
          <path d={arc(TRACK, -SWEEP, SWEEP)} className="tb-dial-track" />
          <motion.path d={arcPath} className="tb-dial-arc" />
          {Array.from({ length: detents + 1 }, (_, i) => {
            const deg = -SWEEP + (i / detents) * SWEEP * 2
            const big = i % major === 0 || i === detents
            const [x1, y1] = polar(57, deg), [x2, y2] = polar(big ? 67 : 63, deg)
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="tb-dial-tick" data-on={i <= idx} data-major={big} />
          })}
          <motion.g style={{ rotate: angle }}>
            <circle cx={C} cy={C} r={40} className="tb-dial-cap" />
            <circle cx={C} cy={C} r={33} className="tb-dial-cap-in" />
            <line x1={C} y1={C - 20} x2={C} y2={C - 31} className="tb-dial-pip" />
          </motion.g>
        </svg>
      </div>
      <div className="tb-dial-read">
        <output className="tb-dial-value" aria-hidden>{value} %</output>
        <span>Ganancia</span>
      </div>
      <div className="tb-dial-presets" role="group" aria-label="Valores rápidos">
        {presets.map((n) => <button key={n} type="button" aria-pressed={value === n} onClick={() => preset(n)}>{n}%</button>)}
      </div>
    </div>
  )
}
