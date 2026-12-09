// Adaptado de Magic UI (MIT), © Magic UI: https://github.com/magicuidesign/magicui
import { useState } from 'react'
import { Bot, Cloud, Code2, Cpu, Database, Terminal, type LucideIcon } from 'lucide-react'
import './OrbitingCircles.css'

const inner = [[Terminal, 'Terminal'], [Code2, 'Código'], [Cpu, 'Cálculo']] as const
const outer = [[Bot, 'Agentes'], [Database, 'Datos'], [Cloud, 'Nube']] as const

function Ring({ items, radius, reverse, duration }: { items: ReadonlyArray<readonly [LucideIcon, string]>; radius: number; reverse?: boolean; duration: number }) {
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
