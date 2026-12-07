import type { CSSProperties, PointerEvent } from 'react'
import { Gauge, Layers, Waves } from 'lucide-react'

type Props = { size?: number }
const items = [
  { icon: Waves, title: 'Movimiento', text: 'Un resorte para todo.' },
  { icon: Layers, title: 'Capas', text: 'Sombras con jerarquía.' },
  { icon: Gauge, title: 'Ritmo', text: 'Tiempos medidos.' },
]

export default function SpotlightCards({ size = 180 }: Props) {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    for (const el of e.currentTarget.children as HTMLCollectionOf<HTMLElement>) {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--tb-x', `${e.clientX - r.left}px`)
      el.style.setProperty('--tb-y', `${e.clientY - r.top}px`)
    }
  }
  return (
    <div className="tb-spot" onPointerMove={move} style={{ '--tb-size': `${size}px` } as CSSProperties}>
      {items.map(({ icon: Icon, title, text }) => (
        <article key={title}><div><Icon size={18} /><strong>{title}</strong><p>{text}</p></div></article>
      ))}
    </div>
  )
}
