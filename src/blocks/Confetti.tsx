import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { PartyPopper } from 'lucide-react'
import { play } from '../lib/sound'

type Props = { pieces?: number; power?: number }
type Bit = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; life: number }
const MAX_BITS = 360

export default function Confetti({ pieces = 70, power = 9 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const bits = useRef<Bit[]>([])
  const raf = useRef(0)

  useEffect(() => () => {
    cancelAnimationFrame(raf.current)
    bits.current = []
  }, [])

  const fire = () => {
    const el = canvas.current
    if (!el) return
    play('success')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dpr = Math.min(devicePixelRatio, 2), w = el.offsetWidth, h = el.offsetHeight
    el.width = w * dpr; el.height = h * dpr
    const ctx = el.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const css = getComputedStyle(el)
    const colors = ['--accent', '--ink', '--ok', '--line-strong'].map((v) => css.getPropertyValue(v).trim())
    bits.current.push(...Array.from({ length: pieces }, () => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, s = power * (0.45 + Math.random() * 0.75)
      return { x: w / 2, y: h / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, w: 4 + Math.random() * 5, h: 3 + Math.random() * 3, c: colors[Math.floor(Math.random() * colors.length)], life: 1 }
    }))
    if (bits.current.length > MAX_BITS) bits.current = bits.current.slice(-MAX_BITS)
    cancelAnimationFrame(raf.current)
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      bits.current = bits.current.filter((b) => b.life > 0 && b.y < h + 20)
      for (const b of bits.current) {
        b.vy += 0.32; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.r += b.vr; b.life -= 0.011
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.globalAlpha = Math.min(1, b.life * 2.5); ctx.fillStyle = b.c
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 2)) + 1); ctx.restore()
      }
      if (bits.current.length) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }

  return (
    <div className="tb-confetti">
      <canvas ref={canvas} aria-hidden />
      <motion.button type="button" data-demo className="tb-btn tb-btn-solid" onClick={fire} whileTap={{ scale: 0.92 }}><PartyPopper size={15} /> Celebrate</motion.button>
    </div>
  )
}
