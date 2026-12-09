// Adapted from SmoothUI (MIT), © 2024 Eduardo Calvo: https://github.com/educlopez/smoothui
import { useRef, useState, type PointerEvent } from 'react'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import './HolographicFoil.css'

export function HolographicFoil() {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const [active, setActive] = useState(false)
  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)
  const sx = useSpring(px, { stiffness: 200, damping: 24 })
  const sy = useSpring(py, { stiffness: 200, damping: 24 })
  const rotateY = useTransform(sx, [0, 1], [-13, 13])
  const rotateX = useTransform(sy, [0, 1], [11, -11])
  const gx = useTransform(sx, (v) => `${v * 100}%`)
  const gy = useTransform(sy, (v) => `${v * 100}%`)
  const shift = useTransform(sx, [0, 1], [-30, 30])
  const foil = useMotionTemplate`linear-gradient(115deg, transparent calc(30% + ${shift}%), rgb(120 200 255 / 0.65) calc(42% + ${shift}%), rgb(255 255 255 / 0.9) calc(50% + ${shift}%), rgb(255 150 220 / 0.6) calc(58% + ${shift}%), transparent calc(70% + ${shift}%))`
  const spot = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.6), transparent 42%)`
  const move = (e: PointerEvent) => {
    if (reduce) return
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    px.set((e.clientX - r.left) / r.width)
    py.set((e.clientY - r.top) / r.height)
    setActive(true)
  }
  const leave = () => { px.set(0.5); py.set(0.5); setActive(false) }
  return (
    <div className="cur-foil-scene" onPointerMove={move} onPointerLeave={leave}>
      <motion.div ref={ref} className="cur-foil" role="img" aria-label="Collectible card with iridescent foil that follows the pointer" style={{ rotateX, rotateY }}>
        <img decoding="async" src="/lab/mount.jpg" alt="" className="cur-foil-photo" width="230" height="310" />
        <motion.span className="cur-foil-sheen" style={{ backgroundImage: foil }} animate={{ opacity: active ? 0.48 : 0.22 }} transition={{ duration: 0.3 }} aria-hidden />
        <motion.span className="cur-foil-spot" style={{ backgroundImage: spot }} animate={{ opacity: active ? 0.4 : 0 }} transition={{ duration: 0.3 }} aria-hidden />
        <span className="cur-foil-meta"><small>EDITION 01 / ALPS</small></span>
      </motion.div>
    </div>
  )
}
