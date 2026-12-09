// Basado en Magic UI (MIT), © Magic UI: https://github.com/magicuidesign/magicui
import { useState } from 'react'
import type { ReactNode, SVGProps } from 'react'
import './OrbitingCircles.css'

const icon = (d: string) => function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" {...props}><path d={d} /></svg>
}
const Bot = icon('M5 8h14v11H5ZM12 4v4M9 12.5v1.5M15 12.5v1.5')
const Cloud = icon('M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9Z')
const Code2 = icon('M8 7l-5 5 5 5M16 7l5 5-5 5')
const Cpu = icon('M7 7h10v10H7ZM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4')
const Database = icon('M5 6c0-1.5 3-3 7-3s7 1.5 7 3-3 3-7 3-7-1.5-7-3ZM5 6v12c0 1.5 3 3 7 3s7-1.5 7-3V6M5 12c0 1.5 3 3 7 3s7-1.5 7-3')
const Terminal = icon('M4 5h16v14H4ZM7 9l3 3-3 3M12 15h5')

const inner = [[Terminal, 'Terminal'], [Code2, 'Código'], [Cpu, 'Cálculo']] as const
const outer = [[Bot, 'Agentes'], [Database, 'Datos'], [Cloud, 'Nube']] as const

function Ring({ items, radius, reverse, duration }: { items: ReadonlyArray<readonly [(props: { size?: number; role?: string; 'aria-label'?: string }) => ReactNode, string]>; radius: number; reverse?: boolean; duration: number }) {
  return (
    <div className="cur-orbit-ring" data-reverse={reverse} style={{ width: radius * 2, height: radius * 2, animationDuration: `${duration}s` }}>
      {items.map(([Icon, label], i) => {
        const angle = (360 / items.length) * i
        return (
          <span key={label} className="cur-orbit-slot" style={{ transform: `rotate(${angle}deg) translateY(-${radius}px)` }}>
            <span className="cur-orbit-un" style={{ transform: `rotate(${-angle}deg)` }}>
              <span className="cur-orbit-node" style={{ animationDuration: `${duration}s` }} data-reverse={reverse} title={label}><Icon size={17} aria-label={label} role="img" /></span>
            </span>
          </span>
        )
      })}
    </div>
  )
}

export function OrbitingCircles() {
  const [paused, setPaused] = useState(false)
  return (
    <button type="button" className="cur-orbit" data-paused={paused} aria-pressed={paused} aria-label={paused ? 'Reanudar órbitas' : 'Pausar órbitas'} onClick={() => setPaused(!paused)}>
      <span className="cur-orbit-guide" style={{ width: 140, height: 140 }} aria-hidden />
      <span className="cur-orbit-guide" style={{ width: 230, height: 230 }} aria-hidden />
      <span className="cur-orbit-core" aria-hidden><i /></span>
      <Ring items={inner} radius={70} duration={22} />
      <Ring items={outer} radius={115} reverse duration={34} />
    </button>
  )
}
