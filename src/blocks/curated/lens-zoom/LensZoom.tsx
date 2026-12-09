// Adapted from Magic UI (MIT), © Magic UI: https://github.com/magicuidesign/magicui
import { useRef, useState, type PointerEvent } from 'react'
import './LensZoom.css'

const W = 260, H = 320, LENS = 112, ZOOM = 2.2

export function LensZoom() {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x: W * 0.62, y: H * 0.42 })
  const move = (e: PointerEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setPos({ x: Math.min(W, Math.max(0, e.clientX - r.left)), y: Math.min(H, Math.max(0, e.clientY - r.top)) })
  }
  return (
    <div className="cur-lens" ref={ref} onPointerMove={move} role="img" aria-label="Mountain photograph with an optical lens that magnifies 2.2 times">
      <img decoding="async" src="/lab/mount.jpg" alt="" width={W} height={H} draggable={false} />
      <span className="cur-lens-glass" aria-hidden style={{ backgroundImage: "url('/lab/mount.jpg')", left: pos.x - LENS / 2, top: pos.y - LENS / 2, backgroundSize: `${W * ZOOM}px ${H * ZOOM}px`, backgroundPosition: `${LENS / 2 - pos.x * ZOOM}px ${LENS / 2 - pos.y * ZOOM}px` }} />
    </div>
  )
}
