import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { blocks } from '../blocks'
import { site } from '../lib/site'

// Onda de puntos viva: deriva sola y reacciona al puntero. Solo se anima mientras el pie es visible.
function FooterWave() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, level: 0, target: 0 }
    let width = 0, height = 0, t = 0, last = 0, raf = 0, visible = false
    // El color se resuelve fuera del bucle de 60 fps: solo cambia con el tema.
    let color = ['23', '24', '26']
    const updateColor = () => { color = getComputedStyle(canvas).color.match(/[\d.]+/g) ?? color }
    updateColor()
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      width = canvas.clientWidth; height = canvas.clientHeight
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const step = 9, cols = Math.max(2, Math.floor(width / step)), rows = Math.floor(height / step)
      for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1)
        const env = Math.sin(u * Math.PI) ** 0.6
        const bump = Math.exp(-(((u - pointer.x) * 7) ** 2)) * pointer.level
        const h = Math.min(1, env * (0.3 + 0.28 * Math.abs(Math.sin(u * 21 + t * 0.9)) + 0.32 * Math.abs(Math.sin(u * 7.3 + 1 + t * 0.5))) + bump * 0.45)
        for (let j = 0; j < rows; j++) {
          const d = (rows - j) / rows
          if (d > h + 0.04) continue
          const lift = bump * Math.exp(-(((j / rows - pointer.y) * 3) ** 2))
          const a = Math.min(0.9, 0.42 * (1 - d / (h + 0.05)) ** 0.5 * (0.35 + (0.65 * j) / rows) + lift * 0.4)
          ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${a.toFixed(3)})`
          ctx.beginPath(); ctx.arc(i * step + step / 2, j * step + step / 2, 1.1 + a * 1.9, 0, Math.PI * 2); ctx.fill()
        }
      }
    }
    const frame = (now: number) => {
      raf = 0
      if (!visible) return
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now
      t += dt
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 7); pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 7)
      pointer.level += (pointer.target - pointer.level) * Math.min(1, dt * 4)
      draw()
      raf = requestAnimationFrame(frame)
    }
    const start = () => { if (!raf && visible && !reduce.matches) { last = performance.now(); raf = requestAnimationFrame(frame) } }
    const still = () => { resize(); updateColor(); draw() }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { still(); start() } else if (raf) { cancelAnimationFrame(raf); raf = 0 } })
    const theme = new MutationObserver(() => { updateColor(); if (visible) draw() })
    const move = (e: PointerEvent) => { if (reduce.matches) return
      const r = canvas.getBoundingClientRect(); pointer.tx = (e.clientX - r.left) / r.width; pointer.ty = (e.clientY - r.top) / r.height; pointer.target = 1 }
    const leave = () => { pointer.target = 0 }
    const footer = canvas.closest('footer') ?? canvas
    io.observe(canvas); theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    footer.addEventListener('pointermove', move as EventListener); footer.addEventListener('pointerleave', leave)
    window.addEventListener('resize', still)
    reduce.addEventListener('change', still)
    return () => { cancelAnimationFrame(raf); io.disconnect(); theme.disconnect(); footer.removeEventListener('pointermove', move as EventListener); footer.removeEventListener('pointerleave', leave); window.removeEventListener('resize', still); reduce.removeEventListener('change', still) }
  }, [])
  return <canvas ref={ref} className="footer-wave" aria-hidden />
}

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <Link to="/" className="wordmark">tacto<span>.ui</span></Link>
          <p>Bloques React interactivos y microinteracciones, vivos y listos para ajustar.</p>
        </div>
        <div>
          <h2>Bloques</h2>
          {blocks.slice(0, 6).map((b) => <Link key={b.slug} to={`/b/${b.slug}`}>{b.name}</Link>)}
        </div>
        <div>
          <h2>Producto</h2>
          <Link to="/bloques">Bloques</Link><Link to="/docs#privacidad">Privacidad y MIT</Link><Link to="/novedades">Novedades</Link>
        </div>
        <div>
          <h2>Recursos</h2>
          <Link to="/docs">Primeros pasos</Link><Link to="/docs#movimiento">Movimiento</Link><Link to="/docs#agentes">Uso con agentes</Link><a href="/llms.txt">llms.txt</a><a href="/r/catalog.json">catalog.json</a><a href={site.repo} target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
      <FooterWave />
      <div className="footer-end"><span>© 2026 Tacto</span><span>Código abierto bajo licencia MIT.</span></div>
    </footer>
  )
}
