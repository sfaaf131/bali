import { useRef } from 'react'
import { motion, useMotionValue, useSpring } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { useFeel } from '../lib/feel'
import { play } from '../lib/sound'

type Props = { strength?: number; reach?: number }

export default function MagneticButton({ strength = 40, reach = 110 }: Props) {
  const { spring } = useFeel()
  const ref = useRef<HTMLButtonElement>(null)
  const x = useSpring(useMotionValue(0), spring), y = useSpring(useMotionValue(0), spring)
  const ix = useSpring(useMotionValue(0), spring), iy = useSpring(useMotionValue(0), spring)
  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2)
    const pull = Math.hypot(dx, dy) < reach ? strength / 100 : 0
    x.set(dx * pull); y.set(dy * pull); ix.set(dx * pull * 0.5); iy.set(dy * pull * 0.5)
  }
  const reset = () => { x.set(0); y.set(0); ix.set(0); iy.set(0) }
  return (
    <div className="tb-magnet" onPointerMove={move} onPointerLeave={reset}>
      <motion.button type="button" ref={ref} style={{ x, y }} whileTap={{ scale: 0.95 }} onClick={() => play('pop')}>
        <motion.span style={{ x: ix, y: iy }}>Get started <ArrowUpRight size={16} /></motion.span>
      </motion.button>
    </div>
  )
}
