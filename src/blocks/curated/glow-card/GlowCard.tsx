// Basado en Motion Primitives (MIT), © 2024 ibelick: https://github.com/ibelick/motion-primitives
import { useRef, type PointerEvent } from 'react'
import type { SVGProps } from 'react'
import './GlowCard.css'

const icon = (d: string) => function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}
const Cpu = icon('M7 7h10v10H7ZM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4')
const Scale = icon('M4 8h16M12 4v16M7 20h10M5 8l-2.5 6h5ZM19 8l-2.5 6h5Z')
const Terminal = icon('M4 5h16v14H4ZM7 9l3 3-3 3M12 15h5')
const Zap = icon('M13 3 5 13h6l-1 8 8-10h-6Z')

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
