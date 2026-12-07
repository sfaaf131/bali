import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useFeel } from '../lib/feel'

type Props = { tilt?: number; glare?: number }

export default function TiltCard({ tilt = 14, glare = 45 }: Props) {
  const { spring } = useFeel()
  const px = useMotionValue(0.5), py = useMotionValue(0.5)
  const rx = useSpring(useTransform(py, [0, 1], [tilt, -tilt]), spring)
  const ry = useSpring(useTransform(px, [0, 1], [-tilt, tilt]), spring)
  const gx = useTransform(px, (v) => `${v * 100}%`), gy = useTransform(py, (v) => `${v * 100}%`)
  const shine = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / ${glare / 100}), transparent 55%)`
  return (
    <div className="tb-tilt-scene"
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height) }}
      onPointerLeave={() => { px.set(0.5); py.set(0.5) }}>
      <motion.div className="tb-tilt" style={{ rotateX: rx, rotateY: ry }}>
        <span className="tb-tilt-chip" />
        <span className="tb-tilt-num">4821 •••• •••• 0375</span>
        <span className="tb-tilt-row"><b>Plan Pro</b><i>12/29</i></span>
        <motion.span className="tb-tilt-glare" style={{ background: shine }} />
      </motion.div>
    </div>
  )
}
