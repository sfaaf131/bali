// Adaptado de Motion Primitives (MIT), © 2024 ibelick: https://github.com/ibelick/motion-primitives
import { useRef, type PointerEvent } from 'react'
import { Cpu, Scale, Terminal, Zap } from 'lucide-react'
import './GlowCard.css'

const tiles = [[Terminal, 'CLI', 'Un comando por bloque'], [Cpu, 'MCP', '9 herramientas de lectura'], [Scale, 'MIT', 'Código tuyo, sin cuotas'], [Zap, '0 ms', 'Sin llamadas a terceros']] as const

export function GlowCard() {
  const grid = useRef<HTMLDivElement>(null)
  const move = (e: PointerEvent) => {
    grid.current?.querySelectorAll<HTMLElement>('.cur-glow-tile').forEach((tile) => {
      const r = tile.getBoundingClientRect()
      tile.style.setProperty('--mx', `${e.clientX - r.left}px`)
      tile.style.setProperty('--my', `${e.clientY - r.top}px`)
    })
  }
  return (
    <div className="cur-glow" ref={grid} onPointerMove={move} role="list" aria-label="Características">
      {tiles.map(([Icon, title, text]) => (
        <div key={title} className="cur-glow-tile" role="listitem">
          <Icon size={18} aria-hidden />
          <b>{title}</b>
          <small>{text}</small>
        </div>
      ))}
    </div>
  )
}
