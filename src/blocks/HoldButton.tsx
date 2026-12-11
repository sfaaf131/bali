import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { Check, Trash2 } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { duration?: number; label?: string; doneLabel?: string }
type Hold = { kind: 'pointer'; id: number } | { kind: 'key'; key: ' ' | 'Enter' }

export default function HoldButton({ duration = 1200, label = 'Hold to delete', doneLabel = 'Deleted' }: Props) {
  const { spring } = useFeel()
  const [done, setDone] = useState(false)
  const progress = useMotionValue(0)
  const clip = useTransform(progress, (p) => `inset(0 ${100 - p * 100}% 0 0)`)
  const run = useRef<ReturnType<typeof animate> | null>(null)
  const timer = useRef(0)
  const active = useRef<Hold | null>(null)
  useEffect(() => () => { active.current = null; run.current?.stop(); clearTimeout(timer.current) }, [])

  const cancel = useCallback(() => {
    if (!active.current) return
    active.current = null
    run.current?.stop()
    if (progress.get() !== 0) run.current = animate(progress, 0, spring)
  }, [progress, spring])

  useEffect(() => {
    const onVisibility = () => { if (document.hidden) cancel() }
    const onEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') cancel() }
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', onEscape, true)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', onEscape, true)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [cancel])

  const press = (hold: Hold) => {
    if (done || active.current) return
    run.current?.stop()
    progress.set(0)
    active.current = hold
    play('lift')
    run.current = animate(progress, 1, {
      duration: duration / 1000,
      ease: 'linear',
      onComplete: () => {
        // A cancelled hold and its replacement can share the same pointer ID.
        if (active.current !== hold) return
        active.current = null
        setDone(true)
        play('success')
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => { setDone(false); progress.set(0) }, 1800)
      },
    })
  }
  const ownsPointer = (e: PointerEvent<HTMLButtonElement>) => active.current?.kind === 'pointer' && active.current.id === e.pointerId
  const releasePointer = (e: PointerEvent<HTMLButtonElement>) => { if (ownsPointer(e)) cancel() }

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
      onPointerDown={(e) => { if (e.isPrimary && e.button === 0) press({ kind: 'pointer', id: e.pointerId }) }}
      onPointerMove={(e) => {
        if (!ownsPointer(e)) return
        // Touch can implicitly capture the pointer, suppressing pointerleave.
        const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect()
        if (e.clientX < left || e.clientX >= right || e.clientY < top || e.clientY >= bottom) cancel()
      }}
      onPointerUp={releasePointer}
      onPointerLeave={releasePointer}
      onPointerCancel={releasePointer}
      onLostPointerCapture={releasePointer}
      onBlur={cancel}
      onKeyDown={(e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return
        e.preventDefault()
        if (!e.repeat) press({ kind: 'key', key: e.key })
      }}
      onKeyUp={(e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return
        e.preventDefault()
        if (active.current?.kind === 'key' && active.current.key === e.key) cancel()
      }}
      aria-label={done ? doneLabel : label}
    >
      {face}
      <motion.span className="tb-hold-fill" style={{ clipPath: clip }} aria-hidden>
        <span className="tb-hold-face tb-hold-fill-face" data-label={done ? doneLabel : label}>{done ? <Check size={16} /> : <Trash2 size={16} />}</span>
      </motion.span>
    </motion.button>
  )
}
