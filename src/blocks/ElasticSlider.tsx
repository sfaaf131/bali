import { useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { Volume1, Volume2 } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { stretch?: number; initial?: number }

export default function ElasticSlider({ stretch = 0.5, initial = 60 }: Props) {
  const { spring } = useFeel()
  const track = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState(initial)
  const [active, setActive] = useState(false)
  const over = useMotionValue(0) // pixels dragged past the track edge
  const scaleX = useTransform(over, (o) => 1 + (Math.abs(o) / 260) * stretch)
  const scaleY = useTransform(over, (o) => 1 - (Math.abs(o) / 260) * stretch * 0.45)
  const origin = useTransform(over, (o) => (o < 0 ? 'right center' : 'left center'))
  const lastStep = useRef(Math.round(initial / 5))

  const move = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    const raw = ((clientX - r.left) / r.width) * 100
    const next = Math.round(Math.max(0, Math.min(100, raw)))
    over.set(clientX < r.left ? clientX - r.left : clientX > r.right ? clientX - r.right : 0)
    const step = Math.round(next / 5)
    if (step !== lastStep.current) { lastStep.current = step; play('tick') }
    setValue(next)
  }
  const end = () => { setActive(false); animate(over, 0, spring) }

  return (
    <div className="tb-elastic">
      <Volume1 size={18} className="tb-elastic-icon" />
      <motion.div
        ref={track}
        className="tb-elastic-track"
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label="Volume"
        style={{ scaleX, scaleY, transformOrigin: origin }}
        animate={{ height: active ? 22 : 12 }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setActive(true); move(e.clientX) }}
        onPointerMove={(e) => { if (active) move(e.clientX) }}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={(e) => {
          const next = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? value + 5
            : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? value - 5
            : e.key === 'PageUp' ? value + 20 : e.key === 'PageDown' ? value - 20
            : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : null
          if (next === null) return
          e.preventDefault()
          const clamped = Math.max(0, Math.min(100, next))
          if (clamped !== value) { lastStep.current = Math.round(clamped / 5); play('tick'); setValue(clamped) }
        }}
      >
        <motion.div className="tb-elastic-fill" animate={{ width: `${value}%` }} transition={active ? { duration: 0 } : spring} />
      </motion.div>
      <Volume2 size={18} className="tb-elastic-icon" />
      <span className="tb-elastic-value">{value}</span>
    </div>
  )
}
