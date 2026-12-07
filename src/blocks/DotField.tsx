import { useCanvas } from '../lib/canvas'

type Props = { gap?: number; reach?: number }

export default function DotField({ gap = 18, reach = 90 }: Props) {
  const ref = useCanvas(({ ctx, w, h, t, pointer, css }) => {
    const ink = css('--line-strong'), accent = css('--accent')
    for (let y = gap / 2; y < h; y += gap) {
      for (let x = gap / 2; x < w; x += gap) {
        const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy)
        const near = Math.max(0, 1 - d / reach)
        const wave = 0.5 + 0.5 * Math.sin(t * 1.4 + x * 0.03 + y * 0.05)
        const push = near * 10
        ctx.beginPath()
        ctx.arc(x + (d ? (dx / d) * push : 0), y + (d ? (dy / d) * push : 0), 1.1 + wave * 0.7 + near * 2.4, 0, Math.PI * 2)
        ctx.fillStyle = near > 0.05 ? accent : ink
        ctx.globalAlpha = near > 0.05 ? 0.35 + near * 0.65 : 0.45 + wave * 0.4
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  })
  return <div className="tb-bg"><canvas ref={ref} aria-hidden /><span>Mueve el cursor</span></div>
}
