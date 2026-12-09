// Adapted from SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useRef, useState, type KeyboardEvent } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import type { SVGProps } from 'react'
import './PowerOffSlide.css'

const icon = (d: string) => function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}
const Power = icon('M12 3v9M6.3 6.8a8 8 0 1 0 11.4 0')

const TRACK = 300, KNOB = 52, MAX = TRACK - KNOB - 12

export function PowerOffSlide() {
  const x = useMotionValue(0)
  const [off, setOff] = useState(false)
  const reduce = useReducedMotion()
  const labelOpacity = useTransform(x, [0, MAX * 0.5], [1, 0])
  const fill = useTransform(x, [0, MAX], [KNOB + 12, TRACK])
  const knob = useRef<HTMLButtonElement>(null)
  const lock = () => { animate(x, MAX, reduce ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 32 }); setOff(true) }
  const reset = () => { animate(x, 0, reduce ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 28 }); setOff(false); knob.current?.focus() }
  const key = (e: KeyboardEvent) => { if (!off && (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); lock() } }
  return (
    <div className="cur-power">
      <div className="cur-power-track" data-off={off}>
        <motion.span className="cur-power-fill" style={{ width: fill }} aria-hidden />
        <motion.span className="cur-power-label" style={{ opacity: labelOpacity }} aria-hidden>Slide to power off</motion.span>
        {off && <span className="cur-power-done" role="status">Powered off</span>}
        <motion.button ref={knob} type="button" className="cur-power-knob" aria-label={off ? 'Device powered off' : 'Slide to power off. Press Enter or ArrowRight to confirm'} drag={off ? false : 'x'} dragConstraints={{ left: 0, right: MAX }} dragElastic={0.08} dragMomentum={false} style={{ x }} onDragEnd={() => (x.get() > MAX * 0.8 ? lock() : animate(x, 0, reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 30 }))} onKeyDown={key} whileTap={{ scale: 0.96 }}>
          <Power size={20} aria-hidden />
        </motion.button>
      </div>
      <button type="button" className="cur-power-reset" onClick={reset} disabled={!off}>Restart</button>
    </div>
  )
}
