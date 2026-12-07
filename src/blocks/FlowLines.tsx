import { useCanvas } from '../lib/canvas'

type Props = { lines?: number; amplitude?: number }

export default function FlowLines({ lines = 14, amplitude = 18 }: Props) {
  const ref = useCanvas(({ ctx, w, h, t, pointer, css }) => {
    const accent = css('--accent'), ink = css('--line-strong')
    ctx.lineWidth = 1.2
    for (let i = 0; i < lines; i++) {
      const base = ((i + 0.5) / lines) * h
      ctx.beginPath()
      for (let x = 0; x <= w; x += 6) {
        const pull = pointer.in ? Math.exp(-((x - pointer.x) ** 2) / 9000) * (pointer.y - base) * 0.35 : 0
        const y = base + Math.sin(x * 0.012 + t * 1.1 + i * 0.55) * amplitude * Math.sin(x / w * Math.PI) + pull
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = i % 4 === 1 ? accent : ink
      ctx.globalAlpha = i % 4 === 1 ? 0.9 : 0.7
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })
  return <div className="tb-bg"><canvas ref={ref} aria-hidden /><span>Las líneas siguen al cursor</span></div>
}
