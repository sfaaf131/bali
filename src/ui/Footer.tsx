import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { blocks } from '../blocks'
import { site } from '../lib/site'

// Live dot wave: drifts gently and reacts to pointer movement. Only animates while visible.
function FooterWave() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, level: 0, target: 0 }
    let width = 0, height = 0, t = 0, last = 0, raf = 0, visible = false
    // Resolve theme color outside the 60fps loop; updates automatically when theme changes.
    let color = ['23', '24', '26']
    let palette: string[] = []
    const BUCKETS = 32
    const updateColor = () => {
      color = getComputedStyle(canvas).color.match(/[\d.]+/g) ?? color
      palette = Array.from({ length: BUCKETS }, (_, i) => `rgba(${color[0]},${color[1]},${color[2]},${((i / (BUCKETS - 1)) * 0.9).toFixed(3)})`)
    }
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
      const paths = Array.from({ length: BUCKETS }, () => new Path2D())
      const counts = new Array<number>(BUCKETS).fill(0)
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
          if (a <= 0) continue
          const bucket = Math.min(BUCKETS - 1, Math.max(0, Math.round((a / 0.9) * (BUCKETS - 1))))
          const x = i * step + step / 2, y = j * step + step / 2, r = 1.1 + a * 1.9
          paths[bucket].moveTo(x + r, y)
          paths[bucket].arc(x, y, r, 0, Math.PI * 2)
          counts[bucket]++
        }
      }
      for (let bucket = 0; bucket < BUCKETS; bucket++) {
        if (!counts[bucket]) continue
        ctx.fillStyle = palette[bucket]
        ctx.fill(paths[bucket])
      }
    }
    const frame = (now: number) => {
      raf = 0
      if (!visible || reduce.matches) return
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now
      t += dt
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 7); pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 7)
      pointer.level += (pointer.target - pointer.level) * Math.min(1, dt * 4)
      draw()
      raf = requestAnimationFrame(frame)
    }
    const start = () => { if (!raf && visible && !reduce.matches) { last = performance.now(); raf = requestAnimationFrame(frame) } }
    const still = () => { resize(); updateColor(); draw() }
    const onReduce = () => {
      if (reduce.matches && raf) { cancelAnimationFrame(raf); raf = 0 }
      still()
      start()
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { still(); start() } else if (raf) { cancelAnimationFrame(raf); raf = 0 } })
    const theme = new MutationObserver(() => { updateColor(); if (visible) draw() })
    const move = (e: PointerEvent) => { if (reduce.matches) return
      const r = canvas.getBoundingClientRect(); pointer.tx = (e.clientX - r.left) / r.width; pointer.ty = (e.clientY - r.top) / r.height; pointer.target = 1 }
    const leave = () => { pointer.target = 0 }
    const footer = canvas.closest('footer') ?? canvas
    io.observe(canvas); theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    footer.addEventListener('pointermove', move as EventListener); footer.addEventListener('pointerleave', leave)
    window.addEventListener('resize', still)
    reduce.addEventListener('change', onReduce)
    return () => { cancelAnimationFrame(raf); io.disconnect(); theme.disconnect(); footer.removeEventListener('pointermove', move as EventListener); footer.removeEventListener('pointerleave', leave); window.removeEventListener('resize', still); reduce.removeEventListener('change', onReduce) }
  }, [])
  return <canvas ref={ref} className="footer-wave" aria-hidden />
}

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <Link to="/" className="wordmark">tacto<span>.ui</span></Link>
          <p>Interactive React blocks and micro-interactions, live and ready to tune.</p>
        </div>
        <div>
          <h2>Blocks</h2>
          {blocks.slice(0, 6).map((b) => <Link key={b.slug} to={`/b/${b.slug}`}>{b.name}</Link>)}
        </div>
        <div>
          <h2>Product</h2>
          <Link to="/blocks">Blocks</Link><Link to="/docs#privacy">Privacy & MIT</Link><Link to="/changelog">Changelog</Link>
        </div>
        <div>
          <h2>Resources</h2>
          <Link to="/docs">Getting started</Link><Link to="/docs#motion">Motion</Link><Link to="/docs#agents">For agents</Link><a href="/llms.txt">llms.txt</a><a href="/r/catalog.json">catalog.json</a><a href={site.repo} target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
      <FooterWave />
      <div className="footer-end"><span>© 2026 Tacto</span><span>Open source under MIT license.</span></div>
    </footer>
  )
}
