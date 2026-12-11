import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { Check, Trash2 } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { duration?: number; label?: string; doneLabel?: string }

export default function HoldButton({ duration = 1200, label = 'Hold to delete', doneLabel = 'Deleted' }: Props) {
  const { spring } = useFeel()
  const [done, setDone] = useState(false)
  const progress = useMotionValue(0)
  const clip = useTransform(progress, (p) => `inset(0 ${100 - p * 100}% 0 0)`)
  const run = useRef<ReturnType<typeof animate> | null>(null)
  const timer = useRef(0)
  useEffect(() => () => { run.current?.stop(); clearTimeout(timer.current) }, [])

  const press = () => {
    if (done) return
    play('lift')
    run.current?.stop()
    run.current = animate(progress, 1, {
      duration: (duration / 1000) * (1 - progress.get()),
      ease: 'linear',
      onComplete: () => {
        setDone(true)
        play('success')
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => { setDone(false); progress.set(0) }, 1800)
      },
    })
  }
  const release = () => {
    if (done || progress.get() === 0) return
    run.current?.stop()
    run.current = animate(progress, 0, spring)
  }

  const face = (
    <span className="tb-hold-face">
      {done ? <Check size={16} /> : <Trash2 size={16} />}
      {done ? doneLabel : label}
    </span>
  )

  return (
    <motion.button
      type="button"
      className="tb-hold"
      data-done={done}
      whileTap={{ scale: 0.97 }}
      onPointerDown={press}
      onPointerUp={release}
      onPointerLeave={release}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press() }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') release() }}
      aria-label={done ? doneLabel : label}
    >
      {face}
      <motion.span className="tb-hold-fill" style={{ clipPath: clip }} aria-hidden>
        <span className="tb-hold-face tb-hold-fill-face" data-label={done ? doneLabel : label}>{done ? <Check size={16} /> : <Trash2 size={16} />}</span>
      </motion.span>
    </motion.button>
  )
}
