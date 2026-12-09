// Adaptado de Magic UI (MIT), © Magic UI: https://github.com/magicuidesign/magicui
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import './ScratchToReveal.css'

const W = 240, H = 170

export function ScratchToReveal() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [revealed, setRevealed] = useState(false)
  const paint = useCallback(() => {
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = W * dpr; c.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#9a9ca3'); g.addColorStop(0.35, '#d9dade'); g.addColorStop(0.55, '#8d8f96'); g.addColorStop(1, '#c4c6cb')
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(0,0,0,0.08)'
    for (let i = 0; i < H; i += 3) ctx.fillRect(0, i, W, 1)
    ctx.fillStyle = '#44464c'; ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center'
    ctx.fillText('Rasca aquí', W / 2, H / 2 + 5)
  }, [])
  useEffect(() => { paint() }, [paint])
  const scratch = (e: PointerEvent) => {
    const c = canvas.current, ctx = c?.getContext('2d')
    if (!c || !ctx || !drawing.current) return
    const r = c.getBoundingClientRect()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath(); ctx.arc(e.clientX - r.left, e.clientY - r.top, 17, 0, Math.PI * 2); ctx.fill()
  }
  const check = () => {
    const c = canvas.current, ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const data = ctx.getImageData(0, 0, c.width, c.height).data
    let clear = 0, total = 0
    for (let i = 3; i < data.length; i += 32) { total++; if (data[i] === 0) clear++ }
    if (clear / total > 0.45) setRevealed(true)
  }
  return (
    <div className="cur-scratch">
      <div className="cur-scratch-card">
        <span className="cur-scratch-badge">MIT · 100% LIBRE</span>
        <canvas ref={canvas} data-revealed={revealed} aria-hidden onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); scratch(e) }} onPointerMove={scratch} onPointerUp={() => { drawing.current = false; check() }} onPointerCancel={() => { drawing.current = false }} />
      </div>
      <div className="cur-scratch-actions">
        {!revealed && <button type="button" onClick={() => setRevealed(true)}>Revelar</button>}
        <button type="button" onClick={() => { setRevealed(false); paint() }}>Reiniciar</button>
      </div>
    </div>
  )
}
